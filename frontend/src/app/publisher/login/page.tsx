import Image from "next/image";
import Link from "next/link";
import AuthForm, {type AuthQuery} from "@/components/AuthForm";
import Icon from "@/components/Icon";
import styles from "./login.module.css";

export const metadata = {title:"Publisher sign in", robots:{index:false,follow:false}};

function Harbour() {
  return <svg className={styles.harbour} aria-hidden="true" viewBox="0 0 560 350" fill="none">
    <circle cx="396" cy="190" r="108" fill="#fff8e4"/>
    <path d="M0 80C130 7 254 206 138 191C54 180 188 38 335 69" stroke="#3564ac" strokeWidth="2.5" strokeDasharray="6 8" strokeLinecap="round"/>
    <path d="M299 49L464 8 361 132 357 82Z" fill="#fff"/>
    <path d="M464 8L357 82 361 132 384 94Z" fill="#719ad6"/>
    <path d="M361 132L371 86 389 97Z" fill="#0b2854"/>
    <path d="M464 8L371 86 427 119Z" fill="#0051df"/>
    <path d="M0 226Q54 194 111 221T235 228Q325 192 407 216Q488 232 560 175V300H0Z" fill="#aac9ec"/>
    <path d="M0 256H72V231H100V210H127V233H159V194H183V215H218V181H246V238H267V208H303V248H328V220H346V232H367V182H391V241H423V201H443V224H475V210H513V242H560V296H0Z" fill="#608abe"/>
    <path d="M0 263H42V244H56V230H78V260H103V247H144V214H166V226H179V256H209V233H235V250H269L274 176 266 166H293L285 176 290 252H313V230H324V202H346V241H370V254H396V228H414V264H433V250H458V231H486V255H514V237H560V292H0Z" fill="#173965"/>
    <path d="M272 162H287L284 151H275Z" fill="#173965"/>
    <path d="M279.5 96V160" stroke="#173965" strokeWidth="3"/>
    <path d="M0 277H560V350H0Z" fill="#b9d6f5"/>
    <path d="M25 295H151M188 295H254M385 295H520M124 311H214M301 316H403M436 324H496M39 336H120M247 336H339" stroke="#f4f9ff" strokeWidth="4" strokeLinecap="round"/>
    <path d="M103 304L137 253V304Z" fill="white"/><path d="M141 274L159 304H141Z" fill="#0051df"/>
    <path d="M96 308H165L155 317H108Z" fill="#173965"/>
  </svg>;
}

export default async function PublisherLogin({searchParams}:{searchParams:Promise<AuthQuery>}) {
  return <div className={styles.shell}>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <header className={styles.header}>
      <Link href="/" aria-label="The Press Release home">
        <Image src="/assets/logo-tpr.png" width={180} height={60} alt="The Press Release" priority/>
      </Link>
      <Link href="/login"><Icon name="book" size={18}/>Reader sign in</Link>
    </header>
    <main id="main-content" className={styles.main}>
      <section aria-labelledby="publisher-title" className={styles.entry}>
        <div className={styles.label}><Icon name="building" size={18}/>Organisation workspace</div>
        <h1 id="publisher-title">Publisher sign in</h1>
        <p>Use your verified account to open your dashboard or set up your organisation.</p>
        <AuthForm mode="publisher-login" query={await searchParams}/>
      </section>
      <aside className={styles.feature}>
        <h2>From draft to newsroom</h2>
        <p>Write your release, invite your team and track editorial review in one place.</p>
        <Harbour/>
      </aside>
    </main>
  </div>;
}
