import AccountAccessPage from "@/components/AccountAccessPage";
import type {AuthQuery} from "@/components/AuthForm";
import Harbour from "../Harbour";

export const metadata={title:"Publisher registration",robots:{index:false,follow:false}};

export default async function Page({searchParams}:{searchParams:Promise<AuthQuery>}) {
  return <AccountAccessPage mode="publisher-register" title="Create a publisher account"
    description="Register with an email address you can verify. Then sign in to set up your organisation."
    feature={{
      title:"Set up your newsroom",
      copy:<p>Create your organisation’s profile, invite your team, and prepare your first press release for editorial review.</p>,
      artwork:<Harbour/>,
    }}
    query={await searchParams}/>;
}
