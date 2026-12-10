import Archive from "@/components/Archive";
import {discoveryMeta} from "@/lib/seo";
export async function generateMetadata({searchParams}:ListProps){return discoveryMeta("/featured","Featured releases","Read the releases selected for the featured collection.",await searchParams);}
import type {ListProps} from "@/lib/public-api";
export default async function Page({searchParams}:ListProps){return <Archive title="Featured releases" path="/featured" query={await searchParams} />;}
