import Image from "next/image";
import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./how-it-works.css";

export default function HowItWorksPage() {
  return (
    <>
      <Header />
      <div className="how-it-works-page">
        <main>
          
  <section className="hero-section" style={{ padding: "100px 0 80px" }}>
    <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
      <div className="hero-content fade-up visible">
        <span className="hero-eyebrow">The Process</span>
        <h1 className="hero-title">How It Works</h1>
        <p className="hero-description" style={{ margin: "0 auto" }}>A seamless process designed to get your business announcements in front of the right New Zealand audiences, journalists, and stakeholders.</p>
      </div>
    </div>
  </section>

  <section className="section-shell" id="process-redesign">
    <div className="container">
      <div className="section-header fade-up visible">
        <span className="section-eyebrow">Simple Process </span>
        <h2 className="section-title">How it works</h2>
        <p className="section-description">
          Publishing your announcement through our editorial platform is incredibly straightforward. Our team handles formatting and indexing optimisation, allowing you to focus on your story while we manage your digital outreach.
        </p>
      </div>

      <div className="process-grid-new">

        {/* Step 1 */}
        <div className="process-card-new fade-up visible">
          <div className="process-card-new-bg step-1"></div>
          <div className="process-card-new-content">
            <div className="process-card-new-badge step-1">
              <span className="process-card-new-badge-text">STEP</span>
              <span className="process-card-new-badge-number">01</span>
            </div>
            <h3 className="process-card-new-title">Submit Your Draft</h3>
            <p className="process-card-new-desc">Upload your press release draft through our secure portal. Provide your multimedia assets, executive quotes, and website links.</p>
          </div>
        </div>

        {/* Step 2 */}
        <div className="process-card-new fade-up visible" style={{ transitionDelay: '100ms' }}>
          <div className="process-card-new-bg step-1"></div>
          <div className="process-card-new-content">
            <div className="process-card-new-badge step-2">
              <span className="process-card-new-badge-text">STEP</span>
              <span className="process-card-new-badge-number">02</span>
            </div>
            <h3 className="process-card-new-title">Editorial Review</h3>
            <p className="process-card-new-desc">Our experienced New Zealand editorial team reviews your release to ensure it meets strict journalistic and syndication standards.</p>
          </div>
        </div>

        {/* Step 3 */}
        <div className="process-card-new fade-up visible" style={{ transitionDelay: '200ms' }}>
          <div className="process-card-new-bg step-1"></div>
          <div className="process-card-new-content">
            <div className="process-card-new-badge step-3">
              <span className="process-card-new-badge-text">STEP</span>
              <span className="process-card-new-badge-number">03</span>
            </div>
            <h3 className="process-card-new-title">Syndication</h3>
            <p className="process-card-new-desc">Once approved, your release is immediately published and distributed across our premium media network and search indices.</p>
          </div>
        </div>

      </div>

      <div style={{ textAlign: "center", marginTop: "48px" }} className="fade-up visible">
        <a className="btn btn-primary btn-icon" href="#submit">
          Submit Your First Announcement
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </div>
  </section>
  
  {/* NEW SECTION: Distribution Network */}
  <section className="section-shell" style={{ padding: "80px 0", backgroundColor: "var(--bg-secondary)" }}>
    <div className="container hero-grid">
      <div className="fade-up visible">
        <span className="hero-eyebrow" style={{ color: "var(--brand-royal-blue)" }}>Extensive Reach</span>
        <h2 className="section-title">Where Your News Goes</h2>
        <p className="section-description" style={{ marginBottom: "20px" }}>We don&apos;t just host your press release; we actively distribute it. Our syndication network guarantees maximum visibility across multiple high-authority channels.</p>
        <ul style={{ listStyle: "none", padding: 0, marginBottom: "30px" }}>
          <li style={{ marginBottom: "12px", display: "flex", alignItems: "flex-start", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>National News Aggregators:</strong> We add your news directly into our extensive network of custom-built news sites.</div></li>
          <li style={{ marginBottom: "12px", display: "flex", alignItems: "flex-start", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>Financial & Industry Terminals:</strong> Targeted placement for public companies, financial institutions, and specialised B2B sectors.</div></li>
          <li style={{ marginBottom: "12px", display: "flex", alignItems: "flex-start", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>Global Search Engines:</strong> Immediate indexing on Google and Bing, driving high-quality, long-term organic traffic to your website.</div></li>
        </ul>
      </div>
      <div className="fade-up visible" style={{ borderRadius: "var(--radius-md)", overflow: "hidden", boxShadow: "var(--shadow-lg)" }}>
        <Image width={800} height={533} unoptimized src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Data and analytics dashboard" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      </div>
    </div>
  </section>

  {/* NEW SECTION: The Campaign Timeline */}
  <section className="section-shell" style={{ padding: "80px 0", backgroundColor: "var(--brand-deep-navy)", color: "white" }}>
    <div className="container" style={{ textAlign: "center" }}>
      <h2 className="section-title" style={{ color: "white" }}>The Campaign Timeline</h2>
      <p className="section-description" style={{ maxWidth: "700px", margin: "0 auto 48px", color: "rgba(255,255,255,0.8)" }}>From the moment you hit submit to the delivery of your final analytics report, we ensure a smooth, professional experience.</p>
      
      <div className="list-grid-3x3">
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", padding: "32px", textAlign: "left", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--brand-secondary)", marginBottom: "12px" }}>Day 1: Submission</div>
          <p style={{ fontSize: "0.95rem", color: "rgba(255,255,255,0.9)" }}>You upload your content. Our editors immediately begin formatting, checking links, and optimising your metadata for search visibility.</p>
        </div>
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", padding: "32px", textAlign: "left", transitionDelay: "100ms", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--brand-secondary)", marginBottom: "12px" }}>Day 2: Publication</div>
          <p style={{ fontSize: "0.95rem", color: "rgba(255,255,255,0.9)" }}>The release goes live on our platform and is pushed to our syndication partners. Journalists and search engines begin indexing your news.</p>
        </div>
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", padding: "32px", textAlign: "left", transitionDelay: "200ms", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--brand-secondary)", marginBottom: "12px" }}>Day 7: Reporting</div>
          <p style={{ fontSize: "0.95rem", color: "rgba(255,255,255,0.9)" }}>We provide you with a comprehensive report containing all the direct links to exactly where your press release was published.</p>
        </div>
      </div>
    </div>
  </section>
  
  <section style={{ padding: "80px 0", backgroundColor: "white", color: "var(--brand-deep-navy)" }}>
    <div className="container hero-grid">
      <div className="fade-up visible">
        <h2 className="section-title" style={{ color: "var(--brand-deep-navy)" }}>Ready to share your news?</h2>
        <p className="section-description" style={{ color: "var(--text-muted)" }}>Our streamlined process ensures your business announcements get the professional treatment they deserve.</p>
        <a href="#submit" className="btn btn-primary" style={{ marginTop: "24px" }}>Start Your Submission</a>
      </div>
      <div className="fade-up visible" style={{ borderRadius: "var(--radius-md)", overflow: "hidden", boxShadow: "var(--shadow-lg)" }}>
        <Image width={800} height={533} unoptimized src="https://images.unsplash.com/photo-1551434678-e076c223a692?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Team collaborating on laptop" style={{ width: "100%", height: "auto", display: "block" }} />
      </div>
    </div>
  </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
