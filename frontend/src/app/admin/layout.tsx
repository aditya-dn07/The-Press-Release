import {staffRead} from '@/lib/staff-server';
import AdminShell from '@/components/AdminShell';
import './admin.css';
export const metadata={title:'Staff workspace',robots:{index:false,follow:false}};
export default async function Layout({children}:{children:React.ReactNode}){
  const context=await staffRead<{administrator:boolean}>('context');
  return <AdminShell administrator={context.administrator}>{children}</AdminShell>;
}
