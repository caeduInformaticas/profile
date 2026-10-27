import {ExternalLink,FileText,Play} from 'lucide-react';
import {copy,t,type Locale,type MediaAsset} from '@portfolio/content';
import {safeUrl,safeYoutubeEmbed} from '../lib/youtube';
export function MediaCard({media,locale}:{media:MediaAsset;locale:Locale}){
 const c=copy[locale];const url=(media.url || '').trim();
 const videoEmbed=media.kind==='video'&&url?safeYoutubeEmbed(url):null;
 const externalUrl=url?safeUrl(url):null;
 return <div className="media-card">
   {media.kind==='image'&&url?<img src={url} alt={t(media.alt,locale)} loading="lazy"/>:null}
   {videoEmbed?<div className="video-frame"><iframe src={videoEmbed} title={t(media.title,locale)} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen/></div>:null}
   {media.kind==='video'&&url&&!videoEmbed&&externalUrl?<a className="asset-link" href={externalUrl} target="_blank" rel="noopener noreferrer"><ExternalLink/> {c.openExternalResource}</a>:null}
   {(media.kind==='document'||media.kind==='link')&&externalUrl?<a className="asset-link" href={externalUrl} target="_blank" rel="noopener noreferrer"><FileText/> {t(media.title,locale)} <ExternalLink size={16}/></a>:null}
   {!url?<div className="media-pending"><Play/><span>{c.mediaPending}</span></div>:null}
   <div className="media-caption"><span>{t(media.title,locale)}</span>{url.startsWith('/assets/')&&<em>{c.demo}</em>}</div>
 </div>
}
