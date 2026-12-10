import Archive from "@/components/Archive";
import {discoveryMeta} from "@/lib/seo";
export async function generateMetadata({searchParams}:ListProps){return discoveryMeta("/press-releases","Press release archive","Search published announcements by industry, location and date.",await searchParams);}
import type {ListProps} from "@/lib/public-api";
export default async function Page({searchParams}:ListProps){return <Archive title="Press releases" path="/press-releases" query={await searchParams} filterForm feed="/feed.xml"/>;}
