import { articleKey } from "@/lib/releases";
import { notFound, redirect } from "next/navigation";
import { staffRead } from "@/lib/staff-server";
import AdminArticle, { type Article } from "@/components/AdminArticle";

export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(!articleKey.test(id))notFound();
  const article=await staffRead<Article>("articles/"+id,true);
  if(id!==article.slug) redirect("/admin/articles/"+article.slug);
  return <AdminArticle key={article.id+":"+article.revision} article={article}/>;
}
