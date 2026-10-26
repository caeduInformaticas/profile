/** Build-time SEO snapshots for Firebase Hosting. This is a CLI script, not an API/backend. */
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(import.meta.dirname,'..');
const dist=path.join(root,'apps/web/dist');
const html=await readFile(path.join(dist,'index.html'),'utf8');
// Node >=22.18 strips the type-only import and annotation in defaults.ts.
const {demoContent}=await import(pathToFileURL(path.join(root,'packages/content/src/defaults.ts')).href);
const localeText=(obj,lang)=>obj?.[lang]||obj?.es||'';
const escapeHtml=(s='')=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
let site=process.env.VITE_SITE_URL;
if(!site){try{const env=await readFile(path.join(root,'apps/web/.env'),'utf8');site=env.match(/^VITE_SITE_URL=(.*)$/m)?.[1]?.trim();}catch{}}
site=(site||'https://example.web.app').replace(/\/$/,'');
const routes=[];
for(const lang of ['es','en']){
 routes.push({lang,slug:'',project:undefined});
 for(const project of demoContent.projects.filter(p=>p.published))routes.push({lang,slug:`projects/${project.slug}`,project});
}
for(const {lang,slug,project} of routes){
 const url=`${site}/${lang}${slug?'/'+slug:''}`;
 const title=project?`${localeText(project.title,lang)} | ${demoContent.profile.name}`:localeText(demoContent.seo.title,lang);
 const desc=project?localeText(project.summary,lang):localeText(demoContent.seo.description,lang);
 const image=project?.cover||demoContent.seo.socialImage;
 const imgUrl=image.startsWith('https://')?image:site+image;
 let out=html.replace('<html lang="es">',`<html lang="${lang}">`);
 out=out.replace(/<title>[^<]*<\/title>/,`<title>${escapeHtml(title)}</title>`);
 for(const [selector,content] of [['description',desc],['keywords',localeText(demoContent.seo.keywords,lang)],['twitter:title',title],['twitter:description',desc],['twitter:image',imgUrl]]){
  const re=new RegExp('(<meta name="'+selector.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'" content=")[^"]*("\\s*/>)');
  out=out.replace(re,`$1${escapeHtml(content)}$2`);
 }
 for(const [key,value] of [['og:title',title],['og:description',desc],['og:image',imgUrl],['og:locale',lang==='es'?'es_BO':'en_US']]){
  const re=new RegExp('(<meta property="'+key+'" content=")[^"]*("\\s*/>)');out=out.replace(re,`$1${escapeHtml(value)}$2`);
 }
 out=out.replace(/<link rel="canonical" href="[^"]*"\s*\/>/,`<link rel="canonical" href="${escapeHtml(url)}" />`);
 for(const [key,language] of [['es-BO','es'],['en','en'],['x-default','es']]){
  const alt=`${site}/${language}${slug?'/'+slug:''}`;
  out=out.replace(new RegExp('<link rel="alternate" hreflang="'+key+'" href="[^"]*"\\s*/>'),`<link rel="alternate" hreflang="${key}" href="${escapeHtml(alt)}" />`);
 }
 const schema=project?{'@context':'https://schema.org','@type':'CreativeWork',name:title,description:desc,url,author:{'@type':'Person',name:demoContent.profile.name}}:{'@context':'https://schema.org','@type':'Person',name:demoContent.profile.name,jobTitle:'Software Development Team Lead',url,sameAs:[demoContent.profile.linkedin]};
 out=out.replace('</head>',`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script></head>`);
 // Semantic snapshot for search bots/no-JS previews; React replaces it after JS boot.
 const staticSnapshot=project?`<article class="bot-snapshot"><h1>${escapeHtml(localeText(project.title,lang))}</h1><p>${escapeHtml(desc)}</p><h2>${lang==='es'?'El problema':'The problem'}</h2><p>${escapeHtml(localeText(project.problem,lang))}</p><h2>${lang==='es'?'Mi contribución':'My role'}</h2><p>${escapeHtml(localeText(project.role,lang))}</p><h2>${lang==='es'?'Resultados':'Outcomes'}</h2><p>${escapeHtml(localeText(project.outcome,lang))}</p></article>`:`<div class="bot-snapshot"><h1>${escapeHtml(localeText(demoContent.profile.heroTitle,lang))}</h1><p>${escapeHtml(localeText(demoContent.profile.heroDescription,lang))}</p><h2>${lang==='es'?'Proyectos':'Projects'}</h2>${demoContent.projects.filter(p=>p.published).map(p=>`<article><a href="/${lang}/projects/${p.slug}"><h3>${escapeHtml(localeText(p.title,lang))}</h3></a><p>${escapeHtml(localeText(p.summary,lang))}</p></article>`).join('')}</div>`;
 out=out.replace('<div id="root"></div>',`<div id="root">${staticSnapshot}</div>`);
 const dir=path.join(dist,lang,slug);await mkdir(dir,{recursive:true});await writeFile(path.join(dir,'index.html'),out);
}
await writeFile(path.join(dist,'robots.txt'),`User-agent: *\nAllow: /\nDisallow: /es/admin\nDisallow: /en/admin\nSitemap: ${site}/sitemap.xml\n`);
await writeFile(path.join(dist,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(r=>`<url><loc>${escapeHtml(`${site}/${r.lang}${r.slug?'/'+r.slug:''}`)}</loc></url>`).join('')}</urlset>`);
await copyFile(path.join(dist,'es/index.html'),path.join(dist,'index.html'));
console.log(`Generated ${routes.length} static SEO HTML snapshots, robots.txt and sitemap.xml`);
