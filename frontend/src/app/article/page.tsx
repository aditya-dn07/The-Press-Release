import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./article.css";

export default function ArticlePage() {
  return (
    <>
      <Header />
      <div className="article-page">
        <main>

          {/* HERO / FEATURED IMAGE SECTION */}
          <section className="hero-section" style={{ marginTop: "-86px", padding: "140px 0 0", background: "white", position: "relative" }}>
            <div className="container article-container" style={{ position: "relative", zIndex: 10, borderBottom: "1px solid var(--border-color)", paddingBottom: "40px" }}>
              <div style={{ marginBottom: "24px", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--brand-secondary)", fontWeight: 700 }}>
                <a href="index.html" style={{ color: "var(--text-muted)" }}>Home</a> <span style={{ margin: "0 8px", color: "var(--border-color)" }}>/</span> <a href="#technology" style={{ color: "var(--text-muted)" }}>Technology</a> <span style={{ margin: "0 8px", color: "var(--border-color)" }}>/</span> <span style={{ color: "var(--brand-deep-navy)" }}>Press Release</span>
              </div>
              <h1 className="hero-title" style={{ maxWidth: "900px", marginBottom: "24px", fontSize: "clamp(2rem, 5vw, 3.5rem)", color: "var(--brand-deep-navy)" }}>PUNX Launches AI-Native Production Model for Scalable Global Campaigns</h1>
              <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap", fontSize: "0.95rem", color: "var(--text-muted)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <strong>AUCKLAND, New Zealand</strong>
                </div>
                <span style={{ color: "var(--border-color)" }}>|</span>
                <div>June 02, 2026</div>
                <span style={{ color: "var(--border-color)" }}>|</span>
                <div>Source: <strong>PUNX Studios</strong></div>
                <span style={{ color: "var(--border-color)" }}>|</span>
                <div>Author: <strong>Sarah Jenkins</strong></div>
              </div>
            </div>
          </section>

          {/* CONTENT SECTION */}
          <section className="section-shell" style={{ padding: "60px 0" }}>
            <div className="container article-container">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "60px" }}>

                {/* LEFT COLUMN: PRESS RELEASE BODY */}
                <article className="post-body" style={{ fontSize: "1.1rem", lineHeight: 1.8, color: "var(--text-main)" }}>
                  <p style={{ marginBottom: "24px", fontSize: "1.1rem" }}><strong>AUCKLAND, NZ — June 2, 2026 —</strong> PUNX, an innovative digital production house, today announced the launch of its AI-native production model. Designed to bridge the gap between creative ambition and execution, this new system delivers scalable, high-speed global campaign systems without sacrificing quality.</p>

                  <p style={{ marginBottom: "24px", fontSize: "1.1rem" }}>In an era where client demands for diverse, localized, and real-time content are skyrocketing, traditional production pipelines often act as bottlenecks. The PUNX framework leverages advanced machine learning models integrated directly into the creative workflow, reducing turnaround times by up to 60% while simultaneously increasing creative variations.</p>

                  <h3 style={{ margin: "40px 0 20px", fontSize: "1.6rem", color: "var(--brand-deep-navy)" }}>Reimagining the Creative Pipeline</h3>
                  <p style={{ marginBottom: "24px", fontSize: "1.1rem" }}>The newly launched model shifts away from linear production. Instead, it utilizes a &quot;hub-and-spoke&quot; architecture driven by AI generation and automated versioning. This allows creative directors to focus on high-level strategy and concepting, while the AI handles the heavy lifting of adapting formats across global markets, languages, and specific digital platforms.</p>

                  <blockquote style={{ margin: "40px 0", padding: "24px 32px", borderLeft: "4px solid var(--brand-secondary)", background: "var(--bg-secondary)", borderRadius: "0 var(--radius-md) var(--radius-md) 0", fontSize: "1.25rem", fontStyle: "italic", color: "var(--brand-deep-navy)", fontWeight: 500 }}>
                    &quot;We aren&apos;t just adding AI to our workflow as a gimmick; we&apos;ve rebuilt the entire studio around it. Our clients want big ideas, but they also need those ideas to work across thirty different touchpoints by tomorrow morning. This model makes that possible.&quot;
                    <footer style={{ marginTop: "16px", fontSize: "1rem", fontWeight: 700, fontStyle: "normal" }}>— JC Gallegos, Founder & CEO of PUNX</footer>
                  </blockquote>

                  <h3 style={{ margin: "40px 0 20px", fontSize: "1.6rem", color: "var(--brand-deep-navy)" }}>Scalability Without Limits</h3>
                  <p style={{ marginBottom: "24px", fontSize: "1.1rem" }}>Key features of the PUNX AI-native model include:</p>
                  <ul style={{ marginBottom: "24px", paddingLeft: "24px", fontSize: "1.1rem", color: "var(--text-muted)" }}>
                    <li style={{ marginBottom: "12px" }}><strong>Automated Localization:</strong> Real-time translation and cultural adaptation of visual assets.</li>
                    <li style={{ marginBottom: "12px" }}><strong>Predictive Asset Generation:</strong> The system suggests and generates secondary assets based on campaign performance data.</li>
                    <li style={{ marginBottom: "12px" }}><strong>Quality Control Guardrails:</strong> Brand guidelines are hardcoded into the AI parameters, ensuring 100% brand safety across all outputs.</li>
                  </ul>



                  <p style={{ marginBottom: "24px", fontSize: "1.1rem" }}>The roll-out of this new model begins immediately for all enterprise clients, with a staggered release for mid-market partners expected by Q3 2026. For more information regarding the PUNX AI-Native Production Model, visit the company&apos;s official website or contact their press office directly.</p>

                </article>

                {/* RIGHT COLUMN: SIDEBAR */}
                <aside className="post-sidebar">

                  {/* About Company Widget */}
                  <div className="listicle-group" style={{ padding: "24px", marginBottom: "32px", height: "auto" }}>
                    <h3 style={{ fontSize: "1.2rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px", marginBottom: "16px" }}>About PUNX</h3>
                    <p style={{ fontSize: "0.95rem", marginBottom: "16px" }}>PUNX is a forward-thinking creative agency and production house specializing in AI-driven campaign architecture for global brands.</p>
                    <a href="#" style={{ color: "var(--brand-royal-blue)", fontWeight: 700, fontSize: "0.95rem" }}>Visit Website &rarr;</a>
                  </div>

                  {/* Media Contact Widget */}
                  <div className="listicle-group" style={{ padding: "24px", marginBottom: "32px", height: "auto", background: "var(--bg-secondary)" }}>
                    <h3 style={{ fontSize: "1.2rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px", marginBottom: "16px" }}>Media Contact</h3>
                    <ul style={{ listStyle: "none", padding: 0 }}>
                      <li style={{ marginBottom: "8px" }}><strong>Sarah Jenkins</strong></li>
                      <li style={{ marginBottom: "8px", color: "var(--text-muted)", fontSize: "0.95rem" }}>Director of Communications</li>
                      <li style={{ marginBottom: "8px" }}><a href="mailto:press@punx.studio" style={{ color: "var(--brand-royal-blue)" }}>press@punx.studio</a></li>
                      <li style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>+64 9 123 4567</li>
                    </ul>
                  </div>

                  {/* Related Releases Widget */}
                  <div className="listicle-group" style={{ padding: "24px", height: "auto" }}>
                    <h3 style={{ fontSize: "1.2rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px", marginBottom: "16px" }}>More from Technology</h3>
                    <ul style={{ listStyle: "none", padding: 0 }}>
                      <li style={{ marginBottom: "16px" }}>
                        <a href="#" className="hover-grow" style={{ display: "block" }}>
                          <div style={{ fontSize: "0.8rem", color: "var(--brand-secondary)", fontWeight: 700, textTransform: "uppercase", marginBottom: "4px" }}>May 28, 2026</div>
                          <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-strong)", lineHeight: 1.4 }}>TechCorp Announces New Silicon Valley Campus</div>
                        </a>
                      </li>
                      <li style={{ marginBottom: "16px", borderTop: "1px solid var(--border-color)", paddingTop: "16px" }}>
                        <a href="#" className="hover-grow" style={{ display: "block" }}>
                          <div style={{ fontSize: "0.8rem", color: "var(--brand-secondary)", fontWeight: 700, textTransform: "uppercase", marginBottom: "4px" }}>May 15, 2026</div>
                          <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-strong)", lineHeight: 1.4 }}>Innovate AI Secures Series B Funding Round</div>
                        </a>
                      </li>
                    </ul>
                  </div>

                </aside>

              </div>
            </div>
          </section>

        </main>
      </div>
      <Footer />
    </>
  );
}
