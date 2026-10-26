import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeApp, deleteApp} from 'firebase/app';
import {getAuth, connectAuthEmulator, signInWithCustomToken} from 'firebase/auth';
import {getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, writeBatch} from 'firebase/firestore';
import {getStorage, connectStorageEmulator, ref, uploadBytes, getMetadata, getDownloadURL, listAll} from 'firebase/storage';
import {demoContent} from '../packages/content/src/defaults.ts';
import {toPublishedContent} from '../packages/content/src/publication.ts';

const projectId = 'demo-portfolio-security';
const [firestoreRules,storageRules,imageFile] = await Promise.all([
  readFile(new URL('../firestore.rules',import.meta.url),'utf8'),
  readFile(new URL('../storage.rules',import.meta.url),'utf8'),
  readFile(new URL('../apps/web/public/assets/og-default.png',import.meta.url))
]);
const ownerUid = firestoreRules.match(/request\.auth\.uid\s*==\s*'([^']+)'/)?.[1];
assert.ok(ownerUid,'No se encontró el UID dueño en firestore.rules');
assert.ok(storageRules.includes(`request.auth.uid == '${ownerUid}'`),'El UID dueño difiere entre las reglas de Firestore y Storage');

function client(name) {
  const app = initializeApp({apiKey:'fake-api-key',projectId,appId:`test-${name}`,storageBucket:`${projectId}.firebasestorage.app`},name);
  const auth = getAuth(app);
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
  const db = getFirestore(app);
  connectFirestoreEmulator(db,'127.0.0.1',8080);
  const storage = getStorage(app);
  connectStorageEmulator(storage,'127.0.0.1',9199);
  return {app,auth,db,storage};
}

async function signInAs(auth,uid) {
  // The Auth emulator accepts this JSON-only fake custom token; a real service rejects it.
  const result = await signInWithCustomToken(auth,JSON.stringify({uid}));
  assert.equal(result.user.uid,uid);
}

async function expectDenied(operation) {
  await assert.rejects(operation, error => error?.code === 'permission-denied' || error?.code === 'storage/unauthorized');
}

const owner = client('owner');
const visitor = client('visitor');
const stranger = client('stranger');

try {
  await signInAs(owner.auth,ownerUid);
  await signInAs(stranger.auth,'OTHER_UID');

  const ownerFile = ref(owner.storage,'portfolio/security-test.png');
  const imageBytes = new Uint8Array(imageFile);
  await uploadBytes(ownerFile,imageBytes,{contentType:'image/png'});
  assert.equal((await getMetadata(ownerFile)).contentType,'image/png');
  await expectDenied(getMetadata(ref(visitor.storage,'portfolio/security-test.png')));
  await expectDenied(listAll(ref(visitor.storage,'portfolio')));
  await expectDenied(uploadBytes(ref(visitor.storage,'portfolio/unauthorized.png'),imageBytes,{contentType:'image/png'}));
  assert.equal((await listAll(ref(owner.storage,'portfolio'))).items.length,1);
  const sharedUrl = await getDownloadURL(ownerFile);

  const draft = structuredClone(demoContent);
  draft.media[0].url = sharedUrl;
  draft.projects.push({...structuredClone(draft.projects[0]),id:'hidden-project',slug:'hidden-project',published:false,mediaIds:['hidden-asset']});
  draft.media.push({...structuredClone(draft.media[0]),id:'hidden-asset',projectId:'hidden-project',url:'https://example.test/hidden.png'});
  draft.media.push({...structuredClone(draft.media[0]),id:'unlinked-asset',projectId:'',url:'https://example.test/unlinked.png'});
  const published = toPublishedContent(draft);
  const batch = writeBatch(owner.db);
  batch.set(doc(owner.db,'portfolio','draft'),draft);
  batch.set(doc(owner.db,'portfolio','published'),published);
  await batch.commit();

  const publicSnapshot = await getDoc(doc(visitor.db,'portfolio','published'));
  assert.equal(publicSnapshot.exists(),true);
  assert.equal(publicSnapshot.data().projects.some(project => project.id === 'hidden-project'),false);
  assert.equal(publicSnapshot.data().media.some(asset => asset.id === 'hidden-asset' || asset.id === 'unlinked-asset'),false);
  assert.equal(publicSnapshot.data().media.find(asset => asset.id === 'homengine-shot').url,sharedUrl);
  const ownerDraft = await getDoc(doc(owner.db,'portfolio','draft'));
  assert.equal(ownerDraft.data().projects.some(project => project.id === 'hidden-project'),true);
  assert.equal(ownerDraft.data().media.some(asset => asset.id === 'hidden-asset'),true);
  assert.equal(ownerDraft.data().media.some(asset => asset.id === 'unlinked-asset'),true);
  await expectDenied(getDoc(doc(visitor.db,'portfolio','draft')));
  await expectDenied(setDoc(doc(stranger.db,'portfolio','draft'),draft));

  const publicDownload = await fetch(publicSnapshot.data().media.find(asset => asset.id === 'homengine-shot').url);
  assert.equal(publicDownload.status,200);
  assert.deepEqual(new Uint8Array(await publicDownload.arrayBuffer()),imageBytes);
  console.log('Security emulator checks passed');
} finally {
  await Promise.all([deleteApp(owner.app),deleteApp(visitor.app),deleteApp(stranger.app)]);
}
