import ManagedPage from "@/components/ManagedPage";
export default function Page(){return <ManagedPage name="privacy"><Original/></ManagedPage>;}
import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

function Original() {
  return (
    <>
      <Header />
      <div className="privacy-page bg-white min-h-screen">
        <main id="main-content" tabIndex={-1}>
          <section className="hero-section" style={{ padding: "120px 0 80px" }}>
            <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
              <div className="hero-content fade-up visible">
                <span className="hero-eyebrow">Legal</span>
                <h1 className="hero-title">Privacy Policy</h1>
                <p className="hero-description" style={{ margin: "0 auto" }}>
                  Learn how we collect, use, and protect your personal information.
                </p>
              </div>
            </div>
          </section>

          <section className="section-shell" style={{ padding: "40px 0 80px" }}>
            <div className="container" style={{ maxWidth: "800px", margin: "0 auto" }}>
              <div className="content-block" style={{ fontSize: "1.1rem", lineHeight: "1.8", color: "var(--text-main)" }}>
                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>1. Introduction</h3>
                <p style={{ marginBottom: "24px" }}>
                  At The Press Release (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;), we are committed to protecting your privacy. This Privacy Policy explains how your personal information is collected, used, and disclosed by our platform when you use our services.
                </p>

                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>2. Information We Collect</h3>
                <p style={{ marginBottom: "16px" }}>We collect information that you provide directly to us when you submit a press release, create an account, or contact support. This includes:</p>
                <ul style={{ listStyleType: "disc", paddingLeft: "24px", marginBottom: "24px", color: "var(--text-muted)" }}>
                  <li style={{ marginBottom: "8px" }}><strong>Contact Information:</strong> Name, email address, phone number, and company details.</li>
                  <li style={{ marginBottom: "8px" }}><strong>Billing Information:</strong> Payment details processed securely via our payment providers.</li>
                  <li style={{ marginBottom: "8px" }}><strong>Content:</strong> The text, images, and metadata of the press releases you submit.</li>
                </ul>

                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>3. How We Use Your Information</h3>
                <p style={{ marginBottom: "16px" }}>We use the information we collect to:</p>
                <ul style={{ listStyleType: "disc", paddingLeft: "24px", marginBottom: "24px", color: "var(--text-muted)" }}>
                  <li style={{ marginBottom: "8px" }}>Provide, maintain, and improve our publishing services.</li>
                  <li style={{ marginBottom: "8px" }}>Process your transactions and send related information, including invoices.</li>
                  <li style={{ marginBottom: "8px" }}>Distribute your approved press releases to our syndication network.</li>
                  <li style={{ marginBottom: "8px" }}>Respond to your comments, questions, and requests.</li>
                </ul>

                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>4. Data Sharing and Syndication</h3>
                <p style={{ marginBottom: "24px" }}>
                  By submitting a press release, you acknowledge that the content (which may contain personal data like media contact details) is intended for public consumption and will be actively distributed across search engines, news aggregators, and partner networks. We do not sell your private account information to third parties.
                </p>

                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>5. Contact Us</h3>
                <p style={{ marginBottom: "24px" }}>
                  If you have any questions about this Privacy Policy, please contact us at <a href="mailto:news@pressrelease.co.nz" style={{ color: "var(--brand-secondary)", textDecoration: "underline" }}>news@pressrelease.co.nz</a>.
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
      <Footer />
    </>
  );
}
