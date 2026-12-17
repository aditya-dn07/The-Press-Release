import AdminDirectory, { type DirectoryProps } from "@/components/AdminDirectory";

export default async function Page({searchParams}:DirectoryProps) {
  return <AdminDirectory view="publishers" filters={await searchParams}/>;
}
