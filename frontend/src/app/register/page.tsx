import AccountAccessPage from "@/components/AccountAccessPage";
import type {AuthQuery} from "@/components/AuthForm";
import Image from "next/image";

export const metadata={title:"Reader registration",robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}) {
  return <AccountAccessPage mode="register" title="Create a reader account"
    description="Use an email address you can access. We’ll send a verification link before your first sign-in."
    feature={{
      title:"Stay connected to New Zealand stories",
      copy:<p>Save releases for later, follow the topics you care about, and choose which updates land in your inbox.</p>,
      artwork:<Image src="/assets/reader-sign-in.webp" alt="" width={1120} height={747}
        sizes="(max-width: 760px) 100vw, 480px"/>,
    }}
    query={await searchParams}/>;
}
