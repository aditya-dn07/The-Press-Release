import Archive from "@/components/Archive";
import type {ListProps} from "@/lib/public-api";
export default async function Page({searchParams}:ListProps){return <Archive title="Featured releases" path="/featured" query={await searchParams} />;}
