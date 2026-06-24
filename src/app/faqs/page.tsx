"use client";
import React, { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function FAQsPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleAccordion = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const faqs = [
    {
      q: "How do you help with SEO?",
      a: "Publishing a press release through our platform generates authoritative backlinks to your website. Furthermore, our editorial team ensures your release is formatted with proper headings, metadata, and keyword placement so that it ranks exceptionally well on major search engines like Google and Bing."
    },
    {
      q: "How long does editorial review take?",
      a: "Our standard human editorial review is completed within 24 hours of submission. If you select the priority option, your release will be reviewed and published within 4 hours during business days."
    },
    {
      q: "Can I include images and links?",
      a: "Yes. All our plans include up to 3 high-resolution images and up to 4 contextual hyperlinks to your website. We also ensure these images are properly tagged with alt-text to improve image search rankings."
    },
    {
      q: "Do you guarantee media coverage?",
      a: "While we guarantee publication on The Press Release and syndication to our partner networks (which greatly improves search visibility), we cannot guarantee that independent journalists will decide to write an additional feature story about your news."
    },
    {
      q: "Can you write the release for me?",
      a: "Absolutely. We offer a full-service PR writing package where our New Zealand-based copywriters will interview you and draft a professional release from scratch, fully optimised for search engines."
    }
  ];

  return (
    <>
      <Header />
      <div className="faqs-page bg-white min-h-screen">
        <main>
          <section className="hero-section" style={{ padding: "120px 0 80px" }}>
            <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
              <div className="hero-content fade-up visible">
                <span className="hero-eyebrow">Support</span>
                <h1 className="hero-title">Frequently Asked Questions</h1>
                <p className="hero-description" style={{ margin: "0 auto" }}>
                  Everything you need to know about publishing, SEO optimisation, and syndicating your business news.
                </p>
              </div>
            </div>
          </section>

          <section className="section-shell" style={{ padding: "40px 0 80px" }}>
            <div className="container" style={{ maxWidth: "800px", margin: "0 auto" }}>
              <div className="faq-accordion">
                {faqs.map((faq, index) => (
                  <div 
                    key={index} 
                    className={`faq-item fade-up visible`} 
                    style={{ 
                      marginBottom: "16px", 
                      border: "1px solid var(--border-color)", 
                      borderRadius: "var(--radius-md)",
                      overflow: "hidden"
                    }}
                  >
                    <button 
                      onClick={() => toggleAccordion(index)}
                      style={{ 
                        width: "100%", 
                        display: "flex", 
                        justifyContent: "space-between", 
                        alignItems: "center", 
                        padding: "24px", 
                        background: openIndex === index ? "var(--bg-secondary)" : "var(--bg-primary)", 
                        border: "none", 
                        cursor: "pointer",
                        textAlign: "left"
                      }}
                    >
                      <h3 style={{ fontSize: "1.2rem", color: "var(--brand-deep-navy)", margin: 0 }}>{faq.q}</h3>
                      <span style={{ fontSize: "1.5rem", color: "var(--brand-secondary)", fontWeight: 300 }}>
                        {openIndex === index ? "−" : "+"}
                      </span>
                    </button>
                    {openIndex === index && (
                      <div style={{ padding: "0 24px 24px", background: "var(--bg-secondary)" }}>
                        <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", margin: 0, marginTop: "16px" }}>
                          {faq.a}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="section-shell" style={{ padding: "60px 0", textAlign: "center", backgroundColor: "var(--bg-secondary)" }}>
            <div className="container">
              <h2>Still have questions?</h2>
              <p style={{ marginBottom: "30px", color: "var(--text-muted)", maxWidth: "600px", margin: "0 auto 30px" }}>
                Our Auckland-based support team is here to help you navigate your PR and syndication strategy.
              </p>
              <a href="/contact" className="btn btn-primary">Contact Support</a>
            </div>
          </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
