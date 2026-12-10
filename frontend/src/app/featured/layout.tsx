import {meta} from "@/lib/seo";
import type {ReactNode} from "react";
export const metadata=meta("/featured","Featured releases","Selected releases from New Zealand.");
export default function Layout({children}:{children:ReactNode}){return children;}
