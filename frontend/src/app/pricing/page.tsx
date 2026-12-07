import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./pricing.css";

export default function PricingPage() {
  return (
    <>
      <Header />
      <div className="pricing-page">
        <main>
          
  <section className="hero-section" style={{ padding: "100px 0 80px" }}>
    <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
      <div className="hero-content fade-up visible">
        <span className="hero-eyebrow">Plans & Pricing</span>
        <h1 className="hero-title">Transparent Pricing for Maximum Reach</h1>
        <p className="hero-description" style={{ margin: "0 auto" }}>Choose the plan that fits your business needs. All plans include comprehensive editorial review and SEO-optimised formatting. No hidden fees.</p>
      </div>
    </div>
  </section>

  <section className="section-shell" style={{ padding: "80px 0" }}>
    <div className="container">
      <div className="list-grid-3x3">
        
        {/* Free */}
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", position: "relative" }}>
          <h3 style={{ borderBottom: "none", justifyContent: "center", fontSize: "1.5rem" }}>Free</h3>
          <div style={{ textAlign: "center", fontSize: "2.5rem", fontWeight: 900, color: "var(--brand-royal-blue)", marginBottom: "24px" }}>$0<span style={{ fontSize: "1rem", color: "var(--text-muted)", fontWeight: 400 }}>/release</span></div>
          <p style={{ textAlign: "center", marginBottom: "32px" }}>Perfect for occasional company announcements and milestones.</p>
          <ul className="listicle-list" style={{ marginBottom: "40px" }}>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> 24-hour human editorial review</li>
            <li style={{ display: "flex", gap: "10px", color: "var(--text-muted)" }}><span>-</span> No links</li>
            <li style={{ display: "flex", gap: "10px", color: "var(--text-muted)" }}><span>-</span> No distribution</li>
            <li style={{ display: "flex", gap: "10px", color: "var(--text-muted)" }}><span>-</span> No homepage feature placement</li>
          </ul>
          <a href="#submit" className="btn btn-secondary" style={{ width: "100%" }}>Select Free</a>
        </div>

        {/* Premium */}
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", position: "relative", borderColor: "var(--brand-royal-blue)", boxShadow: "var(--shadow-lg)", transform: "scale(1.05)", zIndex: 10, background: "var(--brand-deep-navy)", color: "white" }}>
          <div style={{ position: "absolute", top: "-15px", left: "50%", transform: "translateX(-50%)", background: "var(--brand-secondary)", color: "white", padding: "4px 16px", borderRadius: "var(--radius-full)", fontSize: "0.8rem", fontWeight: 800, textTransform: "uppercase" }}>Maximum Visibility</div>
          <h3 style={{ borderBottom: "none", justifyContent: "center", fontSize: "1.5rem", color: "white" }}>Premium</h3>
          <div style={{ textAlign: "center", fontSize: "2.5rem", fontWeight: 900, color: "var(--brand-secondary)", marginBottom: "24px" }}>$9.49<span style={{ fontSize: "1rem", color: "rgba(255,255,255,0.7)", fontWeight: 400 }}>/release</span></div>
          <p style={{ textAlign: "center", marginBottom: "32px", color: "rgba(255,255,255,0.8)" }}>Extended reach through our syndication network.</p>
          <ul className="listicle-list" style={{ marginBottom: "40px", color: "white" }}>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> 24-hour human editorial review</li>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> 1 link in bio</li>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> Distribution in our network</li>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> Homepage feature placement</li>
          </ul>
          <a href="#submit" className="btn btn-accent" style={{ width: "100%", background: "var(--brand-secondary)", borderColor: "var(--brand-secondary)" }}>Select Premium</a>
        </div>

        {/* Pro */}
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", position: "relative" }}>
          <h3 style={{ borderBottom: "none", justifyContent: "center", fontSize: "1.5rem" }}>Pro</h3>
          <div style={{ textAlign: "center", fontSize: "2.5rem", fontWeight: 900, color: "var(--brand-royal-blue)", marginBottom: "24px" }}>$19.49<span style={{ fontSize: "1rem", color: "var(--text-muted)", fontWeight: 400 }}>/release</span></div>
          <p style={{ textAlign: "center", marginBottom: "32px" }}>Enhanced reach with double the backlink power.</p>
          <ul className="listicle-list" style={{ marginBottom: "40px" }}>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> 24-hour human editorial review</li>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> 2 links in bio</li>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> Distribution in our network</li>
            <li style={{ display: "flex", gap: "10px" }}><span>✓</span> Homepage feature placement</li>
          </ul>
          <a href="#submit" className="btn btn-secondary" style={{ width: "100%" }}>Select Pro</a>
        </div>
        
      </div>
    </div>
  </section>

  {/* NEW SECTION: What's Included / Enterprise */}
  <section className="section-shell" style={{ padding: "80px 0", background: "var(--bg-secondary)" }}>
    <div className="container hero-grid" style={{ alignItems: "center" }}>
      <div className="fade-up visible">
        <h2 className="section-title">Included in every plan</h2>
        <ul style={{ listStyle: "none", padding: 0, marginTop: "24px" }}>
          <li style={{ marginBottom: "16px", display: "flex", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>Permanent Hosting:</strong> Your release lives on our high-authority domain forever, generating long-term backlinks for your website.</div></li>
          <li style={{ marginBottom: "16px", display: "flex", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>Analytics Reporting:</strong> We give you a report containing all the exact links where we added your news.</div></li>
          <li style={{ marginBottom: "16px", display: "flex", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>Social Sharing:</strong> Optimised open-graph tags for perfect rendering on LinkedIn, Twitter, and Facebook.</div></li>
        </ul>
      </div>
      <div className="fade-up visible" style={{ background: "var(--brand-deep-navy)", color: "white", padding: "40px", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-lg)" }}>
        <h3 style={{ color: "white", marginBottom: "16px" }}>Agency & Enterprise Retainers</h3>
        <p style={{ color: "rgba(255,255,255,0.8)", marginBottom: "24px" }}>Publishing more than 5 releases a month? We offer custom API integration, white-label reporting, and discounted volume pricing for PR agencies and large enterprise teams.</p>
        <a href="mailto:news@pressrelease.co.nz" className="btn btn-secondary" style={{ background: "white", color: "var(--brand-deep-navy)", border: "none" }}>Talk to Sales</a>
      </div>
    </div>
  </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
