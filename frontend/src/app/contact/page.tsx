import PublicPage from "@/components/PublicPage";
import ContactForm from "./ContactForm";
export default async function Contact({searchParams}:{searchParams:Promise<{result?:string}>}){
  const {result}=await searchParams;
  const feedback=result==='sent'?'sent':result==='invalid'?'Check your name, email, consent and message length.':result==='limited'?'Too many messages. Wait a minute and try again.':result==='unavailable'||result==='forbidden'?'The message could not be sent. Please try again.':'';
  return <PublicPage title="Contact us" intro="Send an enquiry to The Press Release team."><ContactForm feedback={feedback}/></PublicPage>;
}
