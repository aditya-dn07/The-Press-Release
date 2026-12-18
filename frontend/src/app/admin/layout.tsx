import {staffRead} from '@/lib/staff-server';
import AdminShell from '@/components/AdminShell';
import {withStaffRead} from '@/components/RequestNotice';
import './admin.css';
import './workspace.css';
export const metadata={title:'Staff workspace',robots:{index:false,follow:false}};
export default withStaffRead(async function Layout({children}:{children:React.ReactNode}){
  const context=await staffRead<{administrator:boolean;passwordOnlyAdmin:boolean}>('context');
  return <AdminShell inbox={process.env.ADMIN_CONTACT_INBOX==="true"} administrator={context.administrator} passwordOnlyAdmin={context.passwordOnlyAdmin}>{children}</AdminShell>;
});
