import ReaderPanel, {type Options,type Profile,type ReaderSession} from "@/components/ReaderPanel";
import {accountData} from '@/lib/reader-account';
import {withPublicRateLimit} from '@/components/RequestNotice';
export default withPublicRateLimit(async function Page({searchParams}:{searchParams:Promise<{result?:string}>}){
  const destination='/reader/profile';
  const [profile,options,sessions,me,query]=await Promise.all([
    accountData<Profile>('/reader/profile',destination),accountData<Options>('/reader/options',destination),
    accountData<ReaderSession[]>('/auth/sessions',destination),accountData<{csrfToken:string}>('/me',destination),searchParams,
  ]);
  return <ReaderPanel mode="profile" initial={{profile,options,sessions,csrf:me.csrfToken}} result={query.result}/>;
},true);
