import { notFound } from "next/navigation";
import { staffRead } from "@/lib/staff-server";
import AdminArticle, { type Article } from "@/components/AdminArticle";

export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))notFound();
  if(!(await staffRead<{administrator:boolean}>("context")).administrator)notFound();
  const article=await staffRead<Article>("articles/"+id);
  return <AdminArticle key={article.id+":"+article.revision} article={article}/>;
}
