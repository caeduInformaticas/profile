import type {Locale,PortfolioContent,Project} from '@portfolio/content';
import {t} from '@portfolio/content';
const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/,'');
function ensureMeta(selector:string, attr:string, value:string) {
  let el=document.head.querySelector<HTMLMetaElement>(selector);
  if(!el) {el=document.createElement('meta'); const [key,val]=selector.startsWith('meta[property')?['property',selector.match(/"([^"]+)"/)?.[1]||'']:['name',selector.match(/"([^"]+)"/)?.[1]||''];el.setAttribute(key,val);document.head.appendChild(el);}
  el.setAttribute(attr,value);
}
export function updateSEO(content:PortfolioContent,locale:Locale,project?:Project) {
  const title = project ? `${t(project.title,locale)} | ${content.profile.name}` : t(content.seo.title,locale);
  const description = project ? t(project.summary,locale) : t(content.seo.description,locale);
  const url = `${siteUrl}${window.location.pathname}`;
  const image = project?.cover || content.seo.socialImage;
  const absoluteImage = image.startsWith('http') ? image : `${siteUrl}${image.startsWith('/')?'':'/'}${image}`;
  document.title=title;
  document.documentElement.lang=locale;
  ensureMeta('meta[name="description"]','content',description);
  ensureMeta('meta[name="keywords"]','content',t(content.seo.keywords,locale));
  ensureMeta('meta[property="og:title"]','content',title);
  ensureMeta('meta[property="og:description"]','content',description);
  ensureMeta('meta[property="og:image"]','content',absoluteImage);
  ensureMeta('meta[property="og:url"]','content',url);
  ensureMeta('meta[property="og:locale"]','content',locale==='es'?'es_BO':'en_US');
  ensureMeta('meta[name="twitter:title"]','content',title);
  ensureMeta('meta[name="twitter:description"]','content',description);
  ensureMeta('meta[name="twitter:image"]','content',absoluteImage);
  const canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(canonical)canonical.href=url;
  for(const lang of ['es','en'] as const){const l=document.head.querySelector<HTMLLinkElement>(`link[hreflang="${lang==='es'?'es-BO':'en'}"]`);if(l)l.href=`${siteUrl}/${lang}${project?`/projects/${project.slug}`:''}`;}
  let ld=document.getElementById('portfolio-json-ld'); if(!ld){ld=document.createElement('script');ld.id='portfolio-json-ld';ld.setAttribute('type','application/ld+json');document.head.append(ld);}
  ld.textContent=JSON.stringify(project ? {'@context':'https://schema.org','@type':'CreativeWork',name:title,description,url,author:{'@type':'Person',name:content.profile.name}} : {'@context':'https://schema.org','@type':'Person',name:content.profile.name,description,jobTitle:'Software Development Team Lead',url,knowsAbout:['Technical Product Management','Product Ownership','Fintech B2B','AI Agents'],sameAs:[content.profile.linkedin,content.profile.github].filter(x=>x.startsWith('https://')&&!x.includes('tu-usuario'))});
}
