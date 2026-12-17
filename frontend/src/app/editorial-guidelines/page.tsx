import RichCopy from "@/components/RichCopy";
import {serverApiHeaders,serverApiSignal} from '@/lib/server-api-headers';
import {apiOrigin} from '@/lib/public-api';
import PublicPage from '@/components/PublicPage';
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default async function EditorialGuidelinesPage() {
  const res=await fetch(apiOrigin()+'/public/guidelines',{headers:await serverApiHeaders('GET','/public/guidelines'),signal:serverApiSignal(),cache:'no-store'}).catch(()=>null);
  const guidance=res?.ok?await res.json() as {body:string|null;images?:import("@/lib/content").Copy["images"];rich?:import("@/lib/content").Copy["bodyRich"]}|null:null;
  if(guidance?.body)return <PublicPage title="Editorial Guidelines"><RichCopy images={guidance.images} text={guidance.body} rich={guidance.rich}/></PublicPage>;
  return (
    <>
      <Header />
      <div className="guidelines-page bg-white min-h-screen">
        <main id="main-content" tabIndex={-1}>
          <section className="hero-section" style={{ padding: "120px 0 80px" }}>
            <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
              <div className="hero-content fade-up visible">
                <span className="hero-eyebrow">Editorial Excellence</span>
                <h1 className="hero-title">Editorial Guidelines</h1>
                <p className="hero-description" style={{ margin: "0 auto" }}>
                  Master the art of writing press releases that captivate journalists, engage readers, and dominate search engine results.
                </p>
              </div>
            </div>
          </section>

          <section className="section-shell" style={{ padding: "40px 0 80px" }}>
            <div className="container" style={{ maxWidth: "800px", margin: "0 auto" }}>
              
              <div className="fade-up visible" style={{ marginBottom: "50px" }}>
                <h2 style={{ fontSize: "2rem", color: "var(--brand-deep-navy)", marginBottom: "24px" }}>The Anatomy of a Perfect Release</h2>
                
                <div style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontSize: "1.3rem", color: "var(--brand-deep-navy)", marginBottom: "8px" }}>1. The Headline</h3>
                  <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6" }}>
                    Keep it under 100 characters. It should be factual, active, and highlight the most newsworthy aspect of your story. Ensure your primary keyword is naturally included.
                  </p>
                </div>
                
                <div style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontSize: "1.3rem", color: "var(--brand-deep-navy)", marginBottom: "8px" }}>2. The Dateline & Lead Paragraph</h3>
                  <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6" }}>
                    Start with the City, Country, Date. The first paragraph must concisely answer Who, What, When, Where, and Why within the first 30 to 40 words.
                  </p>
                </div>
                
                <div style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontSize: "1.3rem", color: "var(--brand-deep-navy)", marginBottom: "8px" }}>3. The Body & Quotes</h3>
                  <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6" }}>
                    Expand on the details logically. Include at least one strong, opinionated quote from a key executive or stakeholder. Avoid corporate jargon and keep sentences punchy.
                  </p>
                </div>
                
                <div style={{ marginBottom: "24px" }}>
                  <h3 style={{ fontSize: "1.3rem", color: "var(--brand-deep-navy)", marginBottom: "8px" }}>4. The Boilerplate</h3>
                  <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6" }}>
                    End with a short &quot;About [Company Name]&quot; paragraph, including your website URL and clear media contact details.
                  </p>
                </div>
              </div>

              <div className="fade-up visible" style={{ marginBottom: "50px" }}>
                <h2 style={{ fontSize: "2rem", color: "var(--brand-deep-navy)", marginBottom: "16px" }}>Writing for readers and search</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "1.1rem", lineHeight: "1.6", marginBottom: "24px" }}>
                  Modern press releases need to appeal to both human journalists and search engine algorithms.
                </p>
                
                <ul style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", paddingLeft: "24px" }}>
                  <li style={{ marginBottom: "12px" }}><strong>Maintain Objective Tone:</strong> Write in the third person. Your press release should read like a news article, not an advertisement or a sales pitch.</li>
                  <li style={{ marginBottom: "12px" }}><strong>Strategic Keyword Placement:</strong> Place your most important SEO keywords in the headline and the first paragraph. Use variations of your keyword naturally throughout the body.</li>
                  <li style={{ marginBottom: "12px" }}><strong>Structured Formatting:</strong> Use bullet points, bold text, and clear H2/H3 subheadings. Clean structure makes it easier for readers to scan and search engines to parse your content.</li>
                </ul>
              </div>

              <div className="fade-up visible" style={{ marginBottom: "40px" }}>
                <h2 style={{ fontSize: "2rem", color: "var(--brand-deep-navy)", marginBottom: "24px" }}>Common Mistakes to Avoid</h2>
                
                <ul style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", paddingLeft: "24px" }}>
                  <li style={{ marginBottom: "16px" }}><strong>Over-Hype & Sensationalism:</strong> Using words like &quot;revolutionary,&quot; &quot;groundbreaking,&quot; or &quot;first of its kind&quot; without concrete proof damages your credibility with journalists.</li>
                  <li style={{ marginBottom: "16px" }}><strong>Missing Contact Information:</strong> If a reporter wants to cover your story but can&apos;t find an email address or phone number for media inquiries, they will simply move on to the next pitch.</li>
                </ul>
              </div>

            </div>
          </section>

          <section className="section-shell" style={{ padding: "60px 0", textAlign: "center", backgroundColor: "var(--bg-secondary)" }}>
            <div className="container">
              <h2>Need Help Formatting?</h2>
              <p style={{ marginBottom: "30px", color: "var(--text-muted)" }}>Our editorial team can help you polish your draft before publication.</p>
              <a href="/contact" className="btn btn-primary">Contact Editorial Team</a>
            </div>
          </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
