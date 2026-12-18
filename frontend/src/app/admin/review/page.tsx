import {staffRead} from '@/lib/staff-server';
import AdminDirectory from '@/components/AdminDirectory';
import ReviewQueue, {type Queue} from '@/components/ReviewQueue';
import { statuses } from '@/lib/releases';
import {withStaffRead} from '@/components/RequestNotice';
export default withStaffRead(async function Page({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const query = await searchParams;
  if(query.status==="Draft")return <AdminDirectory view="articles" filters={query} awaitingSubmission/>;
  const status = statuses.find(status => status !== 'Draft' && status === query.status) ?? '';
  const search = typeof query.q === 'string' ? query.q.slice(0, 160) : '';
  const filters=new URLSearchParams();
  if(status)filters.set('status',status);
  if(search)filters.set('q',search);
  const [context,initial]=await Promise.all([
    staffRead<{administrator:boolean}>('context'),
    staffRead<Queue>('releases'+(filters.size?'?'+filters:'')),
  ]);
  return <ReviewQueue initial={initial} administrator={context.administrator} key={status + ':' + search} initialStatus={status} initialSearch={search}/>;
});
