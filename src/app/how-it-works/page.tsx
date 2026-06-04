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

  <section className="section-shell" style={{ padding: "80px 0" }}>
    <div className="container">
      <div className="process-steps-circular">
        <div className="process-step-circle fade-up visible">
          <div className="step-number-badge">1</div>
          <h3>Submit Your Draft</h3>
          <p>Upload your press release draft through our secure portal. Provide your multimedia assets, executive quotes, and website links.</p>
        </div>
        <div className="process-step-circle fade-up visible" style={{ transitionDelay: "100ms" }}>
          <div className="step-number-badge">2</div>
          <h3>Editorial Review</h3>
          <p>Our experienced New Zealand editorial team reviews your release to ensure it meets strict journalistic and syndication standards.</p>
        </div>
        <div className="process-step-circle fade-up visible" style={{ transitionDelay: "200ms" }}>
          <div className="step-number-badge">3</div>
          <h3>Syndication</h3>
          <p>Once approved, your release is immediately published and distributed across our premium media network and search indices.</p>
        </div>
      </div>
    </div>
  </section>
  
  {/* NEW SECTION: Distribution Network */}
  <section className="section-shell" style={{ padding: "80px 0", backgroundColor: "var(--bg-secondary)" }}>
    <div className="container hero-grid">
      <div className="fade-up visible">
        <span className="hero-eyebrow" style={{ color: "var(--brand-royal-blue)" }}>Extensive Reach</span>
        <h2 className="section-title">Where Your News Goes</h2>
        <p className="section-description" style={{ marginBottom: "20px" }}>We don't just host your press release; we actively distribute it. Our syndication network guarantees maximum visibility across multiple high-authority channels.</p>
        <ul style={{ listStyle: "none", padding: 0, marginBottom: "30px" }}>
          <li style={{ marginBottom: "12px", display: "flex", alignItems: "flex-start", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>National News Aggregators:</strong> We add your news directly into our extensive network of custom-built news sites.</div></li>
          <li style={{ marginBottom: "12px", display: "flex", alignItems: "flex-start", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>Financial & Industry Terminals:</strong> Targeted placement for public companies, financial institutions, and specialized B2B sectors.</div></li>
          <li style={{ marginBottom: "12px", display: "flex", alignItems: "flex-start", gap: "12px" }}><strong style={{ color: "var(--brand-royal-blue)" }}>✓</strong> <div><strong>Global Search Engines:</strong> Immediate indexing on Google and Bing, driving high-quality, long-term organic traffic to your website.</div></li>
        </ul>
      </div>
      <div className="fade-up visible" style={{ borderRadius: "var(--radius-md)", overflow: "hidden", boxShadow: "var(--shadow-lg)" }}>
        <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Data and analytics dashboard" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      </div>
    </div>
  </section>

  {/* NEW SECTION: The Campaign Timeline */}
  <section className="section-shell" style={{ padding: "80px 0" }}>
    <div className="container" style={{ textAlign: "center" }}>
      <h2 className="section-title">The Campaign Timeline</h2>
      <p className="section-description" style={{ maxWidth: "700px", margin: "0 auto 48px" }}>From the moment you hit submit to the delivery of your final analytics report, we ensure a smooth, professional experience.</p>
      
      <div className="list-grid-3x3">
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", padding: "32px", textAlign: "left" }}>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--brand-secondary)", marginBottom: "12px" }}>Day 1: Submission</div>
          <p style={{ fontSize: "0.95rem" }}>You upload your content. Our editors immediately begin formatting, checking links, and optimizing your metadata for search visibility.</p>
        </div>
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", padding: "32px", textAlign: "left", transitionDelay: "100ms" }}>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--brand-secondary)", marginBottom: "12px" }}>Day 2: Publication</div>
          <p style={{ fontSize: "0.95rem" }}>The release goes live on our platform and is pushed to our syndication partners. Journalists and search engines begin indexing your news.</p>
        </div>
        <div className="listicle-group fade-up visible" style={{ height: "auto !important", padding: "32px", textAlign: "left", transitionDelay: "200ms" }}>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--brand-secondary)", marginBottom: "12px" }}>Day 7: Reporting</div>
          <p style={{ fontSize: "0.95rem" }}>We provide you with a comprehensive report containing all the direct links to exactly where your press release was published.</p>
        </div>
      </div>
    </div>
  </section>
  
  <section style={{ padding: "80px 0", backgroundColor: "var(--brand-deep-navy)", color: "white" }}>
    <div className="container hero-grid">
      <div className="fade-up visible">
        <h2 className="section-title" style={{ color: "white" }}>Ready to share your news?</h2>
        <p className="section-description" style={{ color: "rgba(255,255,255,0.8)" }}>Our streamlined process ensures your business announcements get the professional treatment they deserve.</p>
        <a href="#submit" className="btn btn-secondary" style={{ marginTop: "24px", background: "white", color: "var(--brand-deep-navy)", border: "none" }}>Start Your Submission</a>
      </div>
      <div className="fade-up visible" style={{ borderRadius: "var(--radius-md)", overflow: "hidden", boxShadow: "var(--shadow-lg)" }}>
        <img src="https://images.unsplash.com/photo-1551434678-e076c223a692?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Team collaborating on laptop" style={{ width: "100%", height: "auto", display: "block" }} />
      </div>
    </div>
  </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
