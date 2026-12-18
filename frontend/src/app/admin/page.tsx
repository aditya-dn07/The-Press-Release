import {Suspense} from 'react';
import ReviewQueue, {type Queue} from '@/components/ReviewQueue';
import {staffRead} from '@/lib/staff-server';
import {Skeleton} from '@/components/AdminUI';
import AdminOverview from '@/components/AdminOverview';
async function Preview(){
  return <ReviewQueue preview initial={await staffRead<Queue>('releases')}/>;
}
export default function Page(){
  return <>
    <Suspense fallback={<Skeleton label="Loading dashboard…"/>}><AdminOverview/></Suspense>
    <Suspense fallback={<Skeleton label="Loading review queue…"/>}><Preview/></Suspense>
  </>;
}
