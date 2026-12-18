import type {AuthQuery} from "@/components/AuthForm";
import Icon from "@/components/Icon";
import AccountAccessPage from "@/components/AccountAccessPage";
import Image from "next/image";
import Link from "next/link";
export const metadata={title:"Reader sign in",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}){
  return <AccountAccessPage mode="login" title="Reader sign in"
    description="Return to your saved stories and the topics you follow."
    feature={{
      title:"Your reading list",
      copy:<>
        <p>Save releases for later, follow industries and places across New Zealand, and choose which updates reach your inbox.</p>
        <Link href="/press-releases">Browse the latest releases <Icon name="arrow" size={18}/></Link>
      </>,
      artwork:<Image src="/assets/reader-sign-in.webp" alt="" width={1120} height={747}
        sizes="(max-width: 760px) 100vw, 480px"/>,
    }}
    query={await searchParams}/>;
}
