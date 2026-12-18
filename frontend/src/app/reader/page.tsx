import ReaderPanel, {type Item} from "@/components/ReaderPanel";
import {accountData} from '@/lib/reader-account';
export default async function Page(){
  const [feed,counts]=await Promise.all([
    accountData<{items:Item[];next?:string}>('/reader/feed','/reader'),
    accountData<{saved:number;followed:number}>('/reader/counts','/reader'),
  ]);
  return <ReaderPanel mode="dashboard" initial={{...feed,counts}}/>;
}
