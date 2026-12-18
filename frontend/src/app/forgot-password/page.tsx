import AccountAccessPage from "@/components/AccountAccessPage";
import type {AuthQuery} from "@/components/AuthForm";

export const metadata={title:"Forgot password",robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}) {
  return <AccountAccessPage mode="forgot-password" title="Forgot password?"
    description="Enter your account email to request a password reset link."
    query={await searchParams}/>;
}
