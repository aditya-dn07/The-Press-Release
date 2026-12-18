import type {AuthQuery} from "@/components/AuthForm";
import AccountAccessPage from "@/components/AccountAccessPage";
import Harbour from "../Harbour";

export const metadata = {title:"Publisher sign in", robots:{index:false,follow:false}};

export default async function PublisherLogin({searchParams}:{searchParams:Promise<AuthQuery>}) {
  return <AccountAccessPage mode="publisher-login" title="Publisher sign in"
    description="Use your verified account to open your dashboard or set up your organisation."
    feature={{
      title:"From draft to newsroom",
      copy:<p>Write your release, invite your team and track editorial review in one place.</p>,
      artwork:<Harbour/>,
    }}
    query={await searchParams}/>;
}
