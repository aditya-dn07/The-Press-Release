import ReviewQueue from '@/components/ReviewQueue';
import {staffRead} from '@/lib/staff-server';
import AdminOverview, {type Dashboard} from '@/components/AdminOverview';
import {withStaffRead} from '@/components/RequestNotice';
export default withStaffRead(async function Page(){
  const [data,context]=await Promise.all([
    staffRead<Dashboard>('dashboard'),staffRead<{administrator:boolean}>('context'),
  ]);
  return <>
    <AdminOverview data={data} administrator={context.administrator}/>
    <ReviewQueue preview initial={data.queue}/>
  </>;
});
