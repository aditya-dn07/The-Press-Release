import Directory from "@/components/Directory";
import {discoveryMeta} from "@/lib/seo";
export async function generateMetadata(){return discoveryMeta("/industries","Industry directory","Browse industries and see their published release counts.");}
export const dynamic="force-dynamic";
export default function Page(){return <Directory type="industries"/>;}
