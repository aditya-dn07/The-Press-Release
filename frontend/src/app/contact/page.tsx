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
                <span className="hero-eyebrow">Support & Inquiries</span>
                <h1 className="hero-title">Contact Us</h1>
                <p className="hero-description" style={{ margin: "0 auto" }}>
                  Have questions about publishing on our network? Our support team is here to help you maximise your press release impact.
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

                {/* Contact Form (Left Side) */}
                <div className="fade-up visible" style={{
                  background: "var(--bg-secondary)",
                  padding: "30px",
                  borderRadius: "var(--radius-lg)"
                }}>
                  <h3 style={{ fontSize: "1.8rem", color: "var(--brand-deep-navy)", marginBottom: "24px", fontFamily: "var(--font-display)" }}>Send us a message</h3>
                  <form onSubmit={(e) => e.preventDefault()}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
                      <div>
                        <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>First Name</label>
                        <input
                          type="text"
                          placeholder="First Name"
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
                        <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>Last Name</label>
                        <input
                          type="text"
                          placeholder="Last Name"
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
                    <div style={{ marginBottom: "20px" }}>
                      <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>Email Address</label>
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
                    <div style={{ marginBottom: "20px" }}>
                      <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "var(--text-primary)" }}>Subject</label>
                      <select
                        style={{
                          width: "100%",
                          padding: "14px 16px",
                          border: "1px solid var(--border-color)",
                          borderRadius: "var(--radius-sm)",
                          fontSize: "1rem",
                          background: "var(--bg-primary)",
                          color: "var(--text-primary)",
                          appearance: "none"
                        }}
                      >
                        <option value="general">General Inquiry</option>
                        <option value="editorial">Editorial Question</option>
                        <option value="billing">Billing Support</option>
                        <option value="partnerships">Partnerships</option>
                      </select>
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

                {/* Contact Information (Right Side) */}
                <div className="fade-up visible">
                  <h2 style={{ fontSize: "2.2rem", color: "var(--brand-deep-navy)", marginBottom: "32px", fontFamily: "var(--font-display)" }}>Newsdesk</h2>
                  
                  <div style={{ marginBottom: "32px" }}>
                    <p style={{ color: "var(--text-muted)", fontSize: "1.1rem", lineHeight: "1.6" }}>
                      Email: <a href="mailto:news@pressrelease.co.nz" style={{ color: "var(--brand-secondary)", textDecoration: "none" }} onMouseOver={(e) => (e.currentTarget.style.color = "var(--accent-color)")} onMouseOut={(e) => (e.currentTarget.style.color = "var(--brand-secondary)")}>news@pressrelease.co.nz</a><br />
                      Phone: <a href="tel:+6441234567" style={{ color: "var(--brand-secondary)", textDecoration: "none" }} onMouseOver={(e) => (e.currentTarget.style.color = "var(--accent-color)")} onMouseOut={(e) => (e.currentTarget.style.color = "var(--brand-secondary)")}>+64 4 123 4567</a>
                    </p>
                  </div>

                  <h2 style={{ fontSize: "2.2rem", color: "var(--brand-deep-navy)", marginBottom: "32px", fontFamily: "var(--font-display)" }}>Business Hours</h2>

                  <div style={{ marginBottom: "32px" }}>
                    <p style={{ color: "var(--text-muted)", fontSize: "1.1rem", lineHeight: "1.6" }}>
                      Monday - Friday 8:00 AM - 6:00 PM (NZT)<br />
                      Saturday 9:00 AM - 1:00 PM (NZT)<br />
                      Sunday Closed
                    </p>
                  </div>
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
