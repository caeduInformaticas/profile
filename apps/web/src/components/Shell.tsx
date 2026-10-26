import {ArrowUpRight,ChevronDown,Globe,Menu,X,FileDown} from 'lucide-react';
import type {ReactNode} from 'react';
import {Link,NavLink,useLocation,useNavigate} from 'react-router-dom';
import {useEffect,useState} from 'react';
import {copy,t,type Locale} from '@portfolio/content';
import {usePortfolio} from '../hooks/usePortfolio';
export function Shell({children,locale}:{children:ReactNode;locale:Locale}) {
 const {content}=usePortfolio();const c=copy[locale], [open,setOpen]=useState(false);const location=useLocation();const navigate=useNavigate();
 useEffect(()=>{setOpen(false);window.scrollTo({top:0,behavior:'instant'});},[location.pathname]);
 const base=`/${locale}`;
 const links=[{label:c.work,url:`${base}/#projects`},{label:c.about,url:`${base}/#about`},{label:c.journey,url:`${base}/#experience`},{label:c.lab,url:`${base}/projects/ai-lab`}];
 const switchLocale=()=>{const target=locale==='es'?'en':'es';navigate(location.pathname.replace(/^\/(es|en)/,`/${target}`)+location.hash);};
 return <div className="site-shell">
   <header className="site-header"><div className="header-inner container">
     <Link className="brand" to={base} aria-label="Inicio / Home"><span className="brand-mark">C<span className="brand-dot">.</span></span><span className="brand-label">PORTFOLIO <b>/</b> 2026</span></Link>
     <nav className="desktop-nav" aria-label={c.menu}>{links.map(l=><a key={l.url} href={l.url}>{l.label}</a>)}</nav>
     <div className="header-actions"><button className="lang-button" onClick={switchLocale} aria-label={`${c.language}: ${locale==='es'?'English':'Español'}`}><Globe size={15}/>{locale.toUpperCase()}<ChevronDown size={12}/></button><a className="contact-button" href={`${base}/#contact`}>{c.contact}<ArrowUpRight size={15}/></a><button className="mobile-menu" aria-label={open?c.close:c.menu} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div>
   </div>{open&&<nav className="mobile-panel" aria-label={c.menu}>{links.map(l=><a href={l.url} key={l.url} onClick={()=>setOpen(false)}>{l.label}</a>)}<a href={`${base}/#contact`}>{c.contact}</a></nav>}</header>
   <main id="main-content">{children}</main>
   <footer className="footer"><div className="container footer-top"><div><span className="footer-name">{content.profile.name}</span><p>{t(content.profile.headline,locale)}</p></div><div className="footer-links"><a href={content.profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={14}/></a>{content.profile.github&&!content.profile.github.includes('tu-usuario')&&<a href={content.profile.github} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={14}/></a>}{content.profile.resumeUrl&&<a href={content.profile.resumeUrl} target="_blank" rel="noopener noreferrer">CV / Resume <FileDown size={14}/></a>}<NavLink to={`${base}/admin`}>Admin</NavLink></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} · {content.profile.name}</span><span>{c.footer}</span></div></footer>
 </div>
}
