import {staffRead} from '@/lib/staff-server';
import AdminDirectory from '@/components/AdminDirectory';
import ReviewQueue from '@/components/ReviewQueue';
import { statuses } from '@/lib/releases';
export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const query = await searchParams;
  if(query.status==="Draft")return <AdminDirectory view="articles" filters={query} awaitingSubmission/>;
  const status = statuses.find(status => status !== 'Draft' && status === query.status) ?? '';
  const search = typeof query.q === 'string' ? query.q.slice(0, 160) : '';
  return <ReviewQueue administrator={(await staffRead<{administrator:boolean}>('context')).administrator} key={status + ':' + search} initialStatus={status} initialSearch={search}/>;
}
