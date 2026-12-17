import {api} from '@/lib/public-api';
import type {Copy,Plan} from '@/lib/content';
import PublicPage from './PublicPage';
import PublishedCopy from './PublishedCopy';

export default async function ManagedPage({name,children}:{name:string;children:React.ReactNode}){
  const [{value},plans]=await Promise.all([
    api<{value:Copy|null}>('pages/'+name).catch(()=>({value:null})),
    name==='pricing'?api<Plan[]>('packages').catch(()=>[]):[]
  ]);
  if(!value&&!plans.length)return children;
  return <PublicPage title={value?.title??'Packages and pricing'} intro={value?.intro}>
    {value&&<PublishedCopy value={value}/>}
    {plans.map((plan,i)=><section className="pricing-announcement" key={i}><h2>{plan.name}</h2>
      <p>{new Intl.NumberFormat('en-NZ',{style:'currency',currency:'NZD'}).format(plan.priceCents!/100)} NZD</p>
      <p>{plan.members} team members · {plan.storageMb} MB storage · {plan.submissions} submissions per rolling 24 hours</p></section>)}
  </PublicPage>;
}
