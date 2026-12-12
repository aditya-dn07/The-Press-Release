import PublicationReport from '@/components/PublicationReport';
export default async function Page({params}:{params:Promise<{id:string}>}){return <PublicationReport id={(await params).id}/>;}
