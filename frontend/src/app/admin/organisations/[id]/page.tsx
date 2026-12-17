import {notFound} from "next/navigation";
import {staffRead} from "@/lib/staff-server";
import AdminPanel from "@/components/AdminPanel";

export default async function Organisation({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const c=await staffRead<{administrator:boolean;userId:string}>("context");
  if(!c.administrator||!/^[\da-f-]{36}$/.test(id))notFound();
  return <AdminPanel section="organisations" currentUserId={c.userId} initialQuery={"id="+id} key={id}/>;
}
