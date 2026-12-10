import Archive from "@/components/Archive";
import type {ListProps} from "@/lib/public-api";
export default async function Page({searchParams}:ListProps){return <Archive title="Press releases" path="/press-releases" query={await searchParams} filterForm feed="/feed.xml"/>;}
