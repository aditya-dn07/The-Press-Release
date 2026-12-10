import Directory from "@/components/Directory";
import {discoveryMeta} from "@/lib/seo";
export async function generateMetadata(){return discoveryMeta("/locations","New Zealand locations","Browse press releases by New Zealand region and city.");}
export const dynamic="force-dynamic";
export default function Page(){return <Directory type="locations"/>;}
