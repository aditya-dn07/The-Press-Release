import AuthForm, {type AuthQuery} from '@/components/AuthForm';
import StaffAccessPage from '@/components/StaffAccessPage';
export const metadata={title:'Admin sign in',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}){return <StaffAccessPage title="Admin sign in" description="Use your administrator or editor email and password. Reader accounts have a separate sign-in page."><AuthForm mode="staff-login" query={await searchParams}/></StaffAccessPage>;}
