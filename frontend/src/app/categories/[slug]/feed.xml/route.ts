import {feed} from "@/lib/feeds";
import type {SlugProps} from "@/lib/public-api";
export const dynamic="force-dynamic";
export async function GET(_:Request,{params}:SlugProps){return feed("categories",(await params).slug);}
