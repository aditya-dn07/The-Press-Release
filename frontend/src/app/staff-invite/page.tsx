import PublicPage from '@/components/PublicPage';
import StaffInvite from '@/components/StaffInvite';
export const metadata={title:'Staff invitation',robots:{index:false,follow:false},referrer:'no-referrer' as const};
export default function Page(){return <PublicPage title="Staff invitation"><StaffInvite/></PublicPage>;}
