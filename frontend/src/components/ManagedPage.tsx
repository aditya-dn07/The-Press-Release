import {entryApi,publicApiUnavailable} from '@/lib/public-api';
import {pages,type Copy,type Plan} from '@/lib/content';
import PublicPage from './PublicPage';
import PublishedCopy from './PublishedCopy';
import PublicWakeup from './PublicWakeup';

export default async function ManagedPage({name,children}:{name:keyof typeof pages;children:React.ReactNode}){
  const [copy,plans]=await Promise.all([
    entryApi<{value:Copy|null}>('pages/'+name).catch(error=>publicApiUnavailable(error)?null:{value:null}),
    name==='pricing'?entryApi<Plan[]>('packages').catch(error=>publicApiUnavailable(error)?null:[]):[]
  ]);
  const value=copy?.value;
  const unavailable=copy===null||plans===null;
  if(!unavailable&&!value&&!plans.length)return children;
  return <PublicPage title={value?.title??(name==='pricing'?'Packages and pricing':pages[name])} intro={value?.intro}>
    {value&&<PublishedCopy value={value}/>}
    {plans?.map((plan,i)=><section className="pricing-announcement" key={i}><h2>{plan.name}</h2>
      <p>{new Intl.NumberFormat('en-NZ',{style:'currency',currency:'NZD'}).format(plan.priceCents!/100)} NZD</p>
      <p>{plan.members} team members · {plan.storageMb} MB storage · {plan.submissions} submissions per rolling 24 hours</p></section>)}
    {unavailable&&<PublicWakeup/>}
  </PublicPage>;
}
