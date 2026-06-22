"use client";
import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function ContactPage() {
  return (
    <>
      <Header />
      <div className="contact-page bg-white min-h-screen">
        <main>
          <section className="hero-section" style={{ padding: "120px 0 80px" }}>
            <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
              <div className="hero-content fade-up visible">
                <span className="hero-eyebrow">Get In Touch</span>
                <h1 className="hero-title">Contact The Press Release</h1>
                <p className="hero-description" style={{ margin: "0 auto" }}>
                  Have questions about our distribution network or need help publishing your news? Our team is here to help.
                </p>
              </div>
            </div>
          </section>

          <section className="section-shell" style={{ padding: "40px 0 80px" }}>
            <div className="container">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                  gap: "48px",
                  maxWidth: "1000px",
                  margin: "0 auto"
                }}
              >

                {/* Contact Information */}
                <div className="fade-up visible">
                  <h2 style={{ fontSize: "2.2rem", color: "var(--brand-deep-navy)", marginBottom: "32px", fontFamily: "var(--font-display)" }}>Contact Information</h2>

                  <div style={{ marginBottom: "32px" }}>
                    <h3 style={{ fontSize: "1.3rem", color: "var(--brand-secondary)", marginBottom: "8px", fontFamily: "var(--font-display)" }}>General Inquiries</h3>
                    <p style={{ color: "var(--text-muted)", fontSize: "1.1rem" }}>
                      <a href="mailto:info@thepressrelease.co.nz" style={{ color: "inherit", textDecoration: "none" }} onMouseOver={(e) => (e.currentTarget.style.color = "var(--accent-color)")} onMouseOut={(e) => (e.currentTarget.style.color = "inherit")}>info@thepressrelease.co.nz</a>
                    </p>
                  </div>

                  <div style={{ marginBottom: "32px" }}>
                    <h3 style={{ fontSize: "1.3rem", color: "var(--brand-secondary)", marginBottom: "8px", fontFamily: "var(--font-display)" }}>Editorial Support</h3>
                    <p style={{ color: "var(--text-muted)", fontSize: "1.1rem" }}>
                      <a href="mailto:news@thepressrelease.co.nz" style={{ color: "inherit", textDecoration: "none" }} onMouseOver={(e) => (e.currentTarget.style.color = "var(--accent-color)")} onMouseOut={(e) => (e.currentTarget.style.color = "inherit")}>news@thepressrelease.co.nz</a>
                    </p>
                  </div>

                  <div style={{ marginBottom: "32px" }}>
                    <h3 style={{ fontSize: "1.3rem", color: "var(--brand-secondary)", marginBottom: "8px", fontFamily: "var(--font-display)" }}>Office Address</h3>
                    <p style={{ color: "var(--text-muted)", fontSize: "1.1rem", lineHeight: "1.6" }}>
                      Auckland CBD<br />
                      Auckland 1010<br />
                      New Zealand
                    </p>
                  </div>
                </div>

                {/* Contact Form */}
                <div className="fade-up visible" style={{
                  background: "var(--bg-secondary)",
                  padding: "30px",
                  borderRadius: "var(--radius-lg)"

                }}>
                  <h3 style={{ fontSize: "1.8rem", color: "var(--brand-deep-navy)", marginBottom: "24px", fontFamily: "var(--font-display)" }}>Send us a message</h3>
                  <form onSubmit={(e) => e.preventDefault()}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
                      <div>
                        <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>Name</label>
                        <input
                          type="text"
                          placeholder="Your Name"
                          style={{
                            width: "100%",
                            padding: "14px 16px",
                            border: "1px solid var(--border-color)",
                            borderRadius: "var(--radius-sm)",
                            fontSize: "1rem",
                            background: "var(--bg-primary)"
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>Email</label>
                        <input
                          type="email"
                          placeholder="your@email.com"
                          style={{
                            width: "100%",
                            padding: "14px 16px",
                            border: "1px solid var(--border-color)",
                            borderRadius: "var(--radius-sm)",
                            fontSize: "1rem",
                            background: "var(--bg-primary)"
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>Phone</label>
                        <input
                          type="tel"
                          placeholder="Your Phone Number"
                          style={{
                            width: "100%",
                            padding: "14px 16px",
                            border: "1px solid var(--border-color)",
                            borderRadius: "var(--radius-sm)",
                            fontSize: "1rem",
                            background: "var(--bg-primary)"
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>Subject</label>
                        <input
                          type="text"
                          placeholder="How can we help?"
                          style={{
                            width: "100%",
                            padding: "14px 16px",
                            border: "1px solid var(--border-color)",
                            borderRadius: "var(--radius-sm)",
                            fontSize: "1rem",
                            background: "var(--bg-primary)"
                          }}
                        />
                      </div>
                    </div>
                    <div style={{ marginBottom: "32px" }}>
                      <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>Message</label>
                      <textarea
                        rows={5}
                        placeholder="Your message..."
                        style={{
                          width: "100%",
                          padding: "14px 16px",
                          border: "1px solid var(--border-color)",
                          borderRadius: "var(--radius-sm)",
                          fontSize: "1rem",
                          fontFamily: "inherit",
                          resize: "vertical",
                          background: "var(--bg-primary)",
                          height: "90px"
                        }}
                      ></textarea>
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "16px", fontSize: "1.1rem" }}>
                      Send Message
                    </button>
                  </form>
                </div>

              </div>
            </div>
          </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
