import AccountAccessPage from "@/components/AccountAccessPage";
import type {AuthQuery} from "@/components/AuthForm";

export const metadata={title:"Reset password",robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}) {
  return <AccountAccessPage mode="reset-password" title="Reset password"
    description="Choose a new password for your account."
    query={await searchParams}/>;
}
