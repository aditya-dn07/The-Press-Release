import ManagedPage from "@/components/ManagedPage";
export default function Page(){return <ManagedPage name="terms"><Original/></ManagedPage>;}
import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

function Original() {
  return (
    <>
      <Header />
      <div className="terms-page bg-white min-h-screen">
        <main id="main-content" tabIndex={-1}>
          <section className="hero-section" style={{ padding: "120px 0 80px" }}>
            <div className="container" style={{ textAlign: "center", maxWidth: "800px", margin: "0 auto" }}>
              <div className="hero-content fade-up visible">
                <span className="hero-eyebrow">Legal</span>
                <h1 className="hero-title">Terms & Conditions</h1>
                <p className="hero-description" style={{ margin: "0 auto" }}>
                  Please read these terms carefully before using our publishing services.
                </p>
              </div>
            </div>
          </section>

          <section className="section-shell" style={{ padding: "40px 0 80px" }}>
            <div className="container" style={{ maxWidth: "800px", margin: "0 auto" }}>
              <div className="content-block" style={{ fontSize: "1.1rem", lineHeight: "1.8", color: "var(--text-main)" }}>
                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>1. Agreement to Terms</h3>
                <p style={{ marginBottom: "24px" }}>
                  By accessing our website and utilising our publishing services, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you are prohibited from using or accessing this site.
                </p>

                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>2. Content Submission Guidelines</h3>
                <p style={{ marginBottom: "16px" }}>When submitting a press release to our platform, you warrant that:</p>
                <ul style={{ listStyleType: "disc", paddingLeft: "24px", marginBottom: "24px", color: "var(--text-muted)" }}>
                  <li style={{ marginBottom: "8px" }}>The content is factually accurate and does not contain misleading information.</li>
                  <li style={{ marginBottom: "8px" }}>You hold the necessary rights, licenses, or permissions to distribute the text, images, and quotes provided.</li>
                  <li style={{ marginBottom: "8px" }}>The content is not defamatory, discriminatory, or promoting illegal activities.</li>
                </ul>
                <p style={{ marginBottom: "24px" }}>
                  We reserve the right to reject, edit, or remove any submission that violates our editorial guidelines without a refund.
                </p>

                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>3. Service Limitations</h3>
                <p style={{ marginBottom: "24px" }}>
                  While we guarantee distribution to our specified network partners, we cannot guarantee specific rankings on third-party search engines or pickup by independent journalists, as these algorithms and editorial decisions are outside of our control.
                </p>

                <h3 style={{ fontSize: "1.5rem", color: "var(--brand-deep-navy)", marginTop: "40px", marginBottom: "16px" }}>4. Limitation of Liability</h3>
                <p style={{ marginBottom: "24px" }}>
                  The Press Release shall not be held liable for any direct, indirect, incidental, or consequential damages resulting from the use or inability to use our services, or from the publication of any content submitted by users.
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
