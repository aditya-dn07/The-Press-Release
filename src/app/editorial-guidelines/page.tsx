"use client";
import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function EditorialGuidelinesPage() {
  return (
    <>
      <Header />
      <div className="guidelines-page bg-white min-h-screen">
        <main>
          <section className="hero-section" style={{ padding: "120px 0 80px" }}>
            <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
              <div className="hero-content fade-up visible">
                <span className="hero-eyebrow">Publishing Standards</span>
                <h1 className="hero-title">Editorial Guidelines</h1>
                <p className="hero-description" style={{ margin: "0 auto" }}>
                  To ensure quality and credibility across our network, all press releases submitted to The Press Release must adhere to these editorial standards.
                </p>
              </div>
            </div>
          </section>

          <section className="section-shell" style={{ padding: "40px 0 80px" }}>
            <div className="container" style={{ maxWidth: "800px", margin: "0 auto" }}>
              <div className="fade-up visible" style={{ marginBottom: "40px" }}>
                <h2 style={{ fontSize: "1.8rem", color: "var(--brand-deep-navy)", marginBottom: "16px" }}>1. Newsworthy Content</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6" }}>
                  All submissions must contain a clear, newsworthy angle. This includes product launches, company milestones, strategic partnerships, new hires, or significant business announcements. We do not publish direct sales letters, spam, or unsubstantiated claims.
                </p>
              </div>

              <div className="fade-up visible" style={{ marginBottom: "40px" }}>
                <h2 style={{ fontSize: "1.8rem", color: "var(--brand-deep-navy)", marginBottom: "16px" }}>2. Objective Tone</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6" }}>
                  Press releases should be written in a professional, objective tone (third-person perspective). Avoid excessive use of hype words, exaggeration, or exclamation marks. Direct quotes may include opinions but should be clearly attributed to a spokesperson.
                </p>
              </div>

              <div className="fade-up visible" style={{ marginBottom: "40px" }}>
                <h2 style={{ fontSize: "1.8rem", color: "var(--brand-deep-navy)", marginBottom: "16px" }}>3. Accurate and Verifiable Information</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6" }}>
                  You are responsible for the accuracy of your content. Statistics, facts, and quotes must be verifiable. We reserve the right to reject releases containing misleading information, hate speech, or defamatory content.
                </p>
              </div>

              <div className="fade-up visible" style={{ marginBottom: "40px" }}>
                <h2 style={{ fontSize: "1.8rem", color: "var(--brand-deep-navy)", marginBottom: "16px" }}>4. Formatting Standards</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", marginBottom: "12px" }}>
                  Please ensure your press release follows these structural guidelines:
                </p>
                <ul style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6", paddingLeft: "24px" }}>
                  <li style={{ marginBottom: "8px" }}><strong>Headline:</strong> Keep it concise and impactful (under 100 characters recommended).</li>
                  <li style={{ marginBottom: "8px" }}><strong>Dateline:</strong> Include the city, country, and date of the announcement.</li>
                  <li style={{ marginBottom: "8px" }}><strong>Length:</strong> Standard press releases should be between 300 and 800 words.</li>
                  <li style={{ marginBottom: "8px" }}><strong>Media:</strong> High-resolution images should include proper captions and alt text.</li>
                </ul>
              </div>

              <div className="fade-up visible" style={{ marginBottom: "40px" }}>
                <h2 style={{ fontSize: "1.8rem", color: "var(--brand-deep-navy)", marginBottom: "16px" }}>5. Restricted Content</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "1.05rem", lineHeight: "1.6" }}>
                  We do not accept press releases related to illegal products or services, explicit adult content, unregulated financial advice, online gambling without proper licensing, or content intending to harm or exploit others.
                </p>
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
