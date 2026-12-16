import AuthForm from '@/components/AuthForm';
import StaffAccessPage from '@/components/StaffAccessPage';
export const metadata={title:'Admin sign in',robots:{index:false,follow:false}};
export default function Page(){return <StaffAccessPage title="Admin sign in" description="Sign in with your named administrator or editor account to continue to the workspace."><AuthForm mode="staff-login"/></StaffAccessPage>;}
