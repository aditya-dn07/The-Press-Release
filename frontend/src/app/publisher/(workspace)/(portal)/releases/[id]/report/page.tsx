import {releaseData} from '@/lib/client-release-server';
import PublicationReport from '@/components/PublicationReport';

export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id,slug}=await releaseData((await params).id,'/report');
  return <PublicationReport id={id} slug={slug}/>;
}
