"use client";
import React, { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./faqs.css";

export default function FaqsPage() {
  return (
    <>
      <Header />
      <div className="faqs-page">
        <main>
          
  <section className="hero-section" style={{ padding: "100px 0 80px" }}>
    <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
      <div className="hero-content fade-up visible">
        <span className="hero-eyebrow">Support</span>
        <h1 className="hero-title">Frequently Asked Questions</h1>
        <p className="hero-description" style={{ margin: "0 auto" }}>Everything you need to know about publishing, SEO optimization, and syndicating your business news.</p>
      </div>
    </div>
  </section>


  <section className="section-shell" style={{ padding: "80px 0", background: "var(--bg-secondary)" }}>
    <div className="container" style={{ maxWidth: "800px", margin: "0 auto" }}>
      
      <details className="faq-details fade-up visible" style={{ background: "var(--bg-primary)", border: "1.5px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "32px", marginBottom: "24px", boxShadow: "var(--shadow-sm)", cursor: "pointer" }}>
        <summary style={{ color: "var(--brand-deep-navy)", fontSize: "1.25rem", fontWeight: 700, fontFamily: "var(--font-display)", display: "flex", justifyContent: "space-between", alignItems: "center", margin: 0 }}>
          <span>How do you help with SEO?</span>
          <span className="faq-icon" style={{ fontSize: "1.8rem", color: "var(--brand-secondary)", fontWeight: 300, transition: "transform 0.3s ease", lineHeight: 1 }}>+</span>
        </summary>
        <p style={{ margin: "20px 0 0 0", color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", borderTop: "1px solid var(--border-color)", paddingTop: "20px" }}>Publishing a press release through our platform generates authoritative backlinks to your website. Furthermore, our editorial team ensures your release is formatted with proper headings, metadata, and keyword placement so that it ranks exceptionally well on major search engines like Google and Bing.</p>
      </details>

      <details className="faq-details fade-up visible" style={{ background: "var(--bg-primary)", border: "1.5px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "32px", marginBottom: "24px", boxShadow: "var(--shadow-sm)", cursor: "pointer" }}>
        <summary style={{ color: "var(--brand-deep-navy)", fontSize: "1.25rem", fontWeight: 700, fontFamily: "var(--font-display)", display: "flex", justifyContent: "space-between", alignItems: "center", margin: 0 }}>
          <span>How long does editorial review take?</span>
          <span className="faq-icon" style={{ fontSize: "1.8rem", color: "var(--brand-secondary)", fontWeight: 300, transition: "transform 0.3s ease", lineHeight: 1 }}>+</span>
        </summary>
        <p style={{ margin: "20px 0 0 0", color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", borderTop: "1px solid var(--border-color)", paddingTop: "20px" }}>Our standard human editorial review is completed within 24 hours of submission. If you select the priority option, your release will be reviewed and published within 4 hours during business days.</p>
      </details>
      
      <details className="faq-details fade-up visible" style={{ background: "var(--bg-primary)", border: "1.5px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "32px", marginBottom: "24px", boxShadow: "var(--shadow-sm)", cursor: "pointer" }}>
        <summary style={{ color: "var(--brand-deep-navy)", fontSize: "1.25rem", fontWeight: 700, fontFamily: "var(--font-display)", display: "flex", justifyContent: "space-between", alignItems: "center", margin: 0 }}>
          <span>Can I include images and links?</span>
          <span className="faq-icon" style={{ fontSize: "1.8rem", color: "var(--brand-secondary)", fontWeight: 300, transition: "transform 0.3s ease", lineHeight: 1 }}>+</span>
        </summary>
        <p style={{ margin: "20px 0 0 0", color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", borderTop: "1px solid var(--border-color)", paddingTop: "20px" }}>Yes. All our plans include up to 3 high-resolution images and up to 4 contextual hyperlinks to your website. We also ensure these images are properly tagged with alt-text to improve image search rankings.</p>
      </details>
      
      <details className="faq-details fade-up visible" style={{ background: "var(--bg-primary)", border: "1.5px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "32px", marginBottom: "24px", boxShadow: "var(--shadow-sm)", cursor: "pointer" }}>
        <summary style={{ color: "var(--brand-deep-navy)", fontSize: "1.25rem", fontWeight: 700, fontFamily: "var(--font-display)", display: "flex", justifyContent: "space-between", alignItems: "center", margin: 0 }}>
          <span>Do you guarantee media coverage?</span>
          <span className="faq-icon" style={{ fontSize: "1.8rem", color: "var(--brand-secondary)", fontWeight: 300, transition: "transform 0.3s ease", lineHeight: 1 }}>+</span>
        </summary>
        <p style={{ margin: "20px 0 0 0", color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", borderTop: "1px solid var(--border-color)", paddingTop: "20px" }}>While we guarantee publication on The Press Release and syndication to our partner networks (which greatly improves search visibility), we cannot guarantee that independent journalists will decide to write an additional feature story about your news.</p>
      </details>
      
      <details className="faq-details fade-up visible" style={{ background: "var(--bg-primary)", border: "1.5px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "32px", boxShadow: "var(--shadow-sm)", cursor: "pointer" }}>
        <summary style={{ color: "var(--brand-deep-navy)", fontSize: "1.25rem", fontWeight: 700, fontFamily: "var(--font-display)", display: "flex", justifyContent: "space-between", alignItems: "center", margin: 0 }}>
          <span>Can you write the release for me?</span>
          <span className="faq-icon" style={{ fontSize: "1.8rem", color: "var(--brand-secondary)", fontWeight: 300, transition: "transform 0.3s ease", lineHeight: 1 }}>+</span>
        </summary>
        <p style={{ margin: "20px 0 0 0", color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", borderTop: "1px solid var(--border-color)", paddingTop: "20px" }}>Absolutely. We offer a full-service PR writing package where our New Zealand-based copywriters will interview you and draft a professional release from scratch, fully optimized for search engines.</p>
      </details>

    </div>
  </section>

  {/* NEW SECTION: Contact */}
  <section className="section-shell" style={{ padding: "80px 0", textAlign: "center" }}>
    <div className="container">
      <h2>Still have questions?</h2>
      <p style={{ marginBottom: "30px", color: "var(--text-muted)" }}>Our Auckland-based support team is here to help you navigate your PR and syndication strategy.</p>
      <a href="mailto:news@pressrelease.co.nz" className="btn btn-secondary">Contact Support</a>
    </div>
  </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
