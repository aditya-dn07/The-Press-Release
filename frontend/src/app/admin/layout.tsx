import {staffRead} from '@/lib/staff-server';
import PublicPage from '@/components/PublicPage';
import WorkspaceNav from '@/components/WorkspaceNav';
export const metadata={title:'Staff workspace',robots:{index:false,follow:false}};
export default async function Layout({children}:{children:React.ReactNode}){
  const context=await staffRead<{administrator:boolean}>('context');
  return <PublicPage title="Staff workspace" intro="Review submissions and manage publication.">
    <WorkspaceNav label="Staff navigation" links={[
      ['/admin','Review queue'],...(context.administrator?[
        ['/admin/organisations','Organisations'],['/admin/taxonomy','Taxonomy'],['/admin/guidelines','Guidelines'],['/admin/readers','Readers'],['/admin/staff','Staff'],['/admin/audit','Audit log'],
      ]:[]),['/staff/mfa','Security'],
    ]}/>{children}</PublicPage>;
}
