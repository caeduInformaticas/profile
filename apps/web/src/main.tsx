import React from 'react';
import ReactDOM from 'react-dom/client';
import {BrowserRouter,Navigate,Route,Routes,useParams} from 'react-router-dom';
import {PortfolioProvider} from './hooks/usePortfolio';
import {Shell} from './components/Shell';
import Home from './pages/Home';
import ProjectPage from './pages/ProjectPage';
import Admin from './pages/Admin';
import './styles/main.css';
import type {Locale} from '@portfolio/content';
function LocaleRoutes(){const {locale:raw}=useParams();const locale:Locale=raw==='en'?'en':'es';if(raw!=='en'&&raw!=='es')return <Navigate to="/es" replace/>;return <PortfolioProvider locale={locale}><Shell locale={locale}><Routes><Route index element={<Home locale={locale}/>}/><Route path="projects/:slug" element={<ProjectPage locale={locale}/>}/><Route path="admin" element={<Admin locale={locale}/>}/><Route path="*" element={<Navigate to={`/${locale}`} replace/>}/></Routes></Shell></PortfolioProvider>}
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><a className="skip-link" href="#main-content">Saltar al contenido / Skip to content</a><Routes><Route path="/" element={<Navigate to="/es" replace/>}/><Route path="/:locale/*" element={<LocaleRoutes/>}/></Routes></BrowserRouter></React.StrictMode>);
