import ReaderPanel, {type Options,type Pref} from "@/components/ReaderPanel";
import {accountData} from '@/lib/reader-account';
import {withPublicRateLimit} from '@/components/RequestNotice';
export default withPublicRateLimit(async function Page({searchParams}:{searchParams:Promise<{result?:string}>}){
  const destination='/reader/preferences';
  const [pref,options,me,query]=await Promise.all([
    accountData<Pref>('/reader/preferences',destination),accountData<Options>('/reader/options',destination),
    accountData<{csrfToken:string}>('/me',destination),searchParams,
  ]);
  return <ReaderPanel mode="preferences" initial={{pref,options,csrf:me.csrfToken}} result={query.result}/>;
},true);
