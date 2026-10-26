import {ArrowLeft,ArrowUpRight,CalendarDays,CheckCircle2,FileText,Lightbulb,Layers3} from 'lucide-react';
import {Link,useParams} from 'react-router-dom';
import {useEffect} from 'react';
import {copy,t,type Locale} from '@portfolio/content';
import {usePortfolio} from '../hooks/usePortfolio';
import {updateSEO} from '../lib/seo';
import {MediaCard} from '../components/Media';
export default function ProjectPage({locale}:{locale:Locale}){
 const {slug}=useParams(),{content}=usePortfolio(), c=copy[locale];
 const project=content.projects.find(p=>p.slug===slug&&p.published);
 useEffect(()=>{updateSEO(content,locale,project);},[content,locale,project]);
 if(!project)return <div className="container not-found"><h1>{c.notFound}</h1><Link to={`/${locale}`}>{c.goHome}</Link></div>;
 const media=content.media.filter(m=>project.mediaIds.includes(m.id));
 return <article className="case-study"><div className="case-hero"><div className="container"><Link className="case-back" to={`/${locale}/#projects`}><ArrowLeft size={17}/>{c.back}</Link><span className="section-kicker light">{project.year} / {c[project.category]}</span><h1>{t(project.title,locale)}</h1><p>{t(project.summary,locale)}</p><div className="case-tags">{project.tags.map(tag=><span key={tag}>{tag}</span>)}</div></div></div>
 <div className="case-cover container"><img src={project.cover} alt={t(project.title,locale)} />{project.cover.startsWith('/assets/')&&<span className="demo-label">{c.demo}</span>}</div>
 <div className="container case-body"><aside className="case-sidebar"><span className="eyebrow-small">CASE STUDY / {project.year}</span><div className="case-nav"><a href="#challenge">01 / {c.challenge}</a><a href="#role">02 / {c.contribution}</a><a href="#process">03 / {c.process}</a><a href="#results">04 / {c.results}</a><a href="#gallery">05 / {c.gallery}</a></div></aside><div className="case-content">
 <section id="challenge"><span className="case-section-number">01 / THE PROBLEM</span><h2>{c.challenge}</h2><p>{t(project.problem,locale)}</p></section>
 <section id="role"><span className="case-section-number">02 / MY ROLE</span><h2>{c.contribution}</h2><p>{t(project.role,locale)}</p></section>
 <section id="process"><span className="case-section-number">03 / THE APPROACH</span><h2>{c.process}</h2><p>{t(project.approach,locale)}</p><div className="case-highlights"><div><Layers3 size={23}/><span>Discovery / Delivery</span></div><div><CalendarDays size={23}/><span>{project.year}</span></div></div></section>
 <section id="results"><span className="case-section-number">04 / OUTCOMES</span><h2>{c.results}</h2><p>{t(project.outcome,locale)}</p><div className="learning-box"><Lightbulb/><div><h3>{c.learning}</h3><p>{t(project.learnings,locale)}</p></div></div></section>
 <section id="gallery"><span className="case-section-number">05 / MATERIAL</span><h2>{c.gallery}</h2><div className="media-grid">{media.length?media.map(m=><MediaCard media={m} locale={locale} key={m.id}/>):<div className="empty-media"><FileText/>{c.mediaPending}</div>}</div></section>
 <div className="case-next"><CheckCircle2/><div><h3>{locale==='es'?'¿Quieres conocer otros proyectos?':'Explore more projects'}</h3><Link to={`/${locale}/#projects`}>{c.additional}<ArrowUpRight size={16}/></Link></div></div>
 </div></div></article>;
}
