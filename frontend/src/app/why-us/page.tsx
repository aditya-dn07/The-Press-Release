import Image from "next/image";
import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./why-us.css";

export default function WhyUsPage() {
  return (
    <>
      <Header />
      <div className="why-us-page">
        <main>
          
  <section className="hero-section" style={{ padding: "100px 0 80px" }}>
    <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
      <div className="hero-content fade-up visible">
        <span className="hero-eyebrow">The Press Release Advantage</span>
        <h1 className="hero-title">Why Choose Us?</h1>
        <p className="hero-description" style={{ margin: "0 auto" }}>We are New Zealand&apos;s premier platform for authentic, high-visibility business announcements, trusted by leading corporate brands and startups alike.</p>
      </div>
    </div>
  </section>

  <section className="section-shell" style={{ padding: "80px 0" }}>
    <div className="container">
      <div className="list-grid-3x3">
        <div className="listicle-group fade-up visible" style={{ height: "auto !important" }}>
          <h3>🇳🇿 Local Expertise</h3>
          <p>We understand the New Zealand market intimately. Our platform is built specifically for Kiwi businesses, ensuring your news resonates with local audiences, stakeholders, and media outlets.</p>
        </div>
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", transitionDelay: "100ms" }}>
          <h3>📈 Superior SEO Visibility</h3>
          <p>Every release is meticulously structured to rank high on search engines. By generating authoritative backlinks, we give your business long-term organic visibility long after the initial publish date.</p>
        </div>
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", transitionDelay: "200ms" }}>
          <h3>✍️ Professional Polish</h3>
          <p>Our editorial team ensures your release meets strict journalistic standards, significantly increasing the likelihood that it will be picked up and featured by mainstream media publications.</p>
        </div>
      </div>
    </div>
  </section>

  {/* NEW SECTION: Authority & Trust */}
  <section className="section-shell" style={{ padding: "80px 0", background: "var(--brand-deep-navy)", color: "white" }}>
    <div className="container">
      <div className="hero-grid" style={{ alignItems: "center" }}>
        <div className="fade-up visible">
          <span className="hero-eyebrow" style={{ color: "var(--brand-secondary)" }}>Media Relations</span>
          <h2 className="section-title" style={{ color: "white" }}>A Trusted Source for Journalists</h2>
          <p className="section-description" style={{ color: "rgba(255,255,255,0.8)", marginBottom: "24px" }}>Journalists receive hundreds of pitches a day. They delete most of them because they are poorly formatted, overly promotional, or lack verifiable facts.</p>
          <p style={{ color: "rgba(255,255,255,0.8)", marginBottom: "24px" }}>Newsrooms trust The Press Release because they know our content has passed through a rigorous editorial desk. We provide them with clean copy, high-resolution multimedia, and clear executive quotes, making their job of covering your story effortless.</p>
          <ul style={{ listStyle: "none", padding: 0, color: "white" }}>
            <li style={{ marginBottom: "10px" }}>✓ Formatted to AP journalistic standards</li>
            <li style={{ marginBottom: "10px" }}>✓ Embedded multimedia assets</li>
          </ul>
        </div>
        <div className="fade-up visible" style={{ borderRadius: "var(--radius-md)", overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)" }}>
          <Image width={800} height={533} unoptimized src="https://images.unsplash.com/photo-1557804506-669a67965ba0?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Professional meeting" style={{ width: "100%", height: "auto", display: "block" }} />
        </div>
      </div>
    </div>
  </section>

  {/* NEW SECTION: Comprehensive Reporting */}
  <section className="section-shell" style={{ padding: "80px 0" }}>
    <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
      <h2 className="section-title">Measurable Impact & Reporting</h2>
      <p className="section-description" style={{ marginBottom: "40px" }}>We believe in complete transparency. Every premium campaign includes a detailed performance report so you can measure your return on investment and present clear results to your stakeholders.</p>
      
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "30px", textAlign: "left", maxWidth: "500px", margin: "0 auto" }}>
        <div style={{ background: "var(--bg-surface)", padding: "30px", borderRadius: "var(--radius-md)", border: "1.5px solid var(--border-color)" }}>
          <h4 style={{ color: "var(--brand-deep-navy)" }}>Syndication Tracking</h4>
          <p style={{ fontSize: "0.95rem", color: "var(--text-muted)" }}>See exactly which news aggregators, websites, and financial portals have picked up and republished your press release.</p>
        </div>
      </div>
    </div>
  </section>

  <section style={{ padding: "0 0 80px" }}>
    <div className="container" style={{ textAlign: "center" }}>
      <Image width={1200} height={800} unoptimized src="https://images.unsplash.com/photo-1542744173-8e7e53415bb0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80" alt="Corporate office meeting" style={{ width: "100%", maxWidth: "1000px", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-lg)" }} />
    </div>
  </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
