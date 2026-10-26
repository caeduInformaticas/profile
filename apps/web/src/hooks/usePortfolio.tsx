import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {demoContent, type Locale, type PortfolioContent} from '@portfolio/content';
import {loadPublished} from '../lib/repository';
type ContentState={content:PortfolioContent; loading:boolean; demo:boolean; warning:string; refresh:()=>void; locale:Locale};
const Context=createContext<ContentState|undefined>(undefined);
export function PortfolioProvider({children,locale}:{children:ReactNode;locale:Locale}) {
  const [content,setContent]=useState<PortfolioContent>(demoContent);
  const [loading,setLoading]=useState(true);
  const [demo,setDemo]=useState(true);
  const [warning,setWarning]=useState('');
  const [counter,setCounter]=useState(0);
  useEffect(()=>{let active=true;loadPublished().then(v=>{if(active){setContent(v.data);setDemo(v.demo);setWarning(v.warning||'');setLoading(false)}});return()=>{active=false;}},[counter]);
  const value=useMemo(()=>({content,loading,demo,warning,locale,refresh:()=>setCounter(v=>v+1)}),[content,loading,demo,warning,locale]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function usePortfolio(){const c=useContext(Context);if(!c)throw new Error('PortfolioProvider not mounted');return c;}
