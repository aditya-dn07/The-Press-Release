"use client";
import { useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Home() {
  useEffect(() => {
    const mobileMenuTrigger = document.getElementById("mobile-menu-trigger");
    const navMenu = document.querySelector(".nav-menu");
    if (mobileMenuTrigger && navMenu) {
      mobileMenuTrigger.addEventListener("click", () => {
        mobileMenuTrigger.classList.toggle("active");
        navMenu.classList.toggle("active");
        document.body.classList.toggle("no-scroll");
      });
    }

    const backToTopBtn = document.getElementById("back-to-top");
    if (backToTopBtn) {
      window.addEventListener("scroll", () => {
        backToTopBtn.classList.toggle("visible", window.scrollY > 400);
      });
      backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const observerOptions = { root: null, rootMargin: "0px", threshold: 0.1 };
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    }, observerOptions);
    document.querySelectorAll(".fade-up").forEach((el) => observer.observe(el));
  }, []);
  return (
    <>
      <Header />

      <main>
        <section className="hero-section" id="home">
          <div className="container hero-grid">
            <div className="hero-content fade-up">
              <span className="hero-eyebrow">
                Publish. Be Seen. Be Trusted.
              </span>
              <h1 className="hero-title">
                Share your business news on a trusted New Zealand platform.
              </h1>
              <p className="hero-description">
                Share your company updates through an editorial platform built
                to improve search visibility, capture media attention, and
                establish credible brand authority across NZ markets.
              </p>
              <div className="hero-buttons">
                <a className="btn btn-accent lineBtn" href="#submit">
                  Submit Press Release
                </a>
                <a className="btn btn-secondary" href="#featured">
                  View Examples
                </a>
              </div>
              {/* <ul className="hero-specs" aria-label="Homepage highlights">
                <li className="spec-item">🇳🇿 NZ business publishing</li>
                <li className="spec-item">📰 Editorial release formats</li>
                <li className="spec-item">🔍 Searchable announcements</li>
              </ul> */}
            </div>

            <div className="hero-news-card fade-up">
              <div className="news-masthead">
                <img
                  src="/assets/logo-tpr.png"
                  alt="The Press Release Logo"
                  style={{ width: "130px", height: "100%", objectFit: "cover" }}
                />
                <span className="news-date">25 May 2026</span>
              </div>
              <article className="news-featured">
                <div
                  className="news-image-wrapper"
                  style={{
                    borderRadius: "var(--radius-md)",
                    overflow: "hidden",
                    marginBottom: "20px",
                    height: "220px",
                  }}
                >
                  <img
                    src="/assets/fintech_hero.png"
                    alt="Fintech Office Auckland"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <span className="news-kicker">
                  <span className="kicker-location">Auckland</span>
                  <span className="kicker-separator">/</span>
                  <span className="kicker-category">Fintech</span>
                </span>
                <h3>
                  AI-powered fintech startup secures £12m Series A funding
                </h3>
                <p>
                  Leading Auckland financial technology platform announces major
                  venture investment to accelerate product scaling and expand
                  domestic engineering teams.
                </p>
                <div className="news-meta">
                  <span>4 min read</span>
                  <span>Technology</span>
                  <span>Startup</span>
                </div>

                <div className="publisher-profile">
                  <img
                    className="publisher-avatar"
                    src="https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?fit=crop&w=150&h=150"
                    alt="Rupert Thorne"
                  />
                  <div className="publisher-info">
                    <span className="publisher-name">Rupert Thorne</span>
                    <span className="publisher-title">Chief Editor</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="section-shell bg-white" id="list-layout">
          <div className="container">
            <div className="section-header fade-up">
              <span className="section-eyebrow">List Layout</span>
              <h2 className="section-title">
                All recent business announcements.
              </h2>
              <p className="section-description">
                Browse our complete, chronological business index for the latest
                NZ corporate announcements. Designed specifically for local
                analysts, investors, and news editors, this scannable listing
                provides fast access to certified domestic business milestones.
              </p>
            </div>

            <div className="list-grid-3x3">
              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/sustainable_packaging.png"
                    alt="Auckland Data Centre"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Auckland</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">
                      Digital Infrastructure
                    </span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Data Centre Developer Opens Sustainable Carbon-Neutral
                    Facility in South Auckland
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    New infrastructure leverages 100 per cent geothermal energy
                    to power next-generation cloud hosting solutions.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    24 May 2026 • 2 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?fit=crop&w=150&h=150"
                      alt="Eleanor Sterling"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Eleanor Sterling</span>
                      <span className="publisher-title">
                        Editorial Director
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/fintech_hero.png"
                    alt="Telehealth Clinic"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Wellington</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Telehealth</span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Healthcare Provider Partners with Regional Trusts to Serve
                    Rural Communities
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    Virtual consultation platform connects remote patients with
                    registered doctors to reduce clinical waiting times.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    23 May 2026 • 3 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?fit=crop&w=150&h=150"
                      alt="Callum Brookes"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Callum Brookes</span>
                      <span className="publisher-title">Technology Desk</span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/saas_funding.png"
                    alt="Retail Store Christchurch"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Christchurch</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Retail Technology</span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Omnichannel E-commerce Platform Announces Physical
                    Canterbury Hub
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    Digital-first retailer opens experiential boutique in
                    central Christchurch to bridge online shopping with high
                    street interaction.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    22 May 2026 • 2 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?fit=crop&w=150&h=150"
                      alt="Fiona Kingsley"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Fiona Kingsley</span>
                      <span className="publisher-title">
                        Financial Correspondent
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/agri_tech.png"
                    alt="Smart Quality Control Hamilton"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Hamilton</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Smart Engineering</span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Industrial Component Maker Deploys AI Quality Control
                    Systems
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    Robotic integration lowers defect rates at Hamilton facility
                    while maintaining full staff employment for operational
                    oversight.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    21 May 2026 • 4 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?fit=crop&w=150&h=150"
                      alt="Gareth Sinclair"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Gareth Sinclair</span>
                      <span className="publisher-title">Regional Editor</span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/biotech_dunedin.png"
                    alt="Marine Bio Lab Otago"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Dunedin</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Biotechnology</span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Otago Biotech Lab Achieved Advanced Therapeutic Approval for
                    Exports
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    Clinical researchers complete safety profiles required for
                    marketing bioactive dressings in US and EU pharmacies.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    20 May 2026 • 3 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?fit=crop&w=150&h=150"
                      alt="Harriet Pemberton"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Harriet Pemberton</span>
                      <span className="publisher-title">
                        Agri-Business Desk
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/agri_tech.png"
                    alt="Hops agriculture nelson"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Nelson</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Sustainable Hops</span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Cooperative secures regional packaging supply agreement
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    Bespoke supply chain initiative ensures domestic hop
                    supplies are wrapped in strictly organic plant fibres.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    19 May 2026 • 2 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?fit=crop&w=150&h=150"
                      alt="Alistair Vance"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Alistair Vance</span>
                      <span className="publisher-title">Senior Analyst</span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/agri_tech.png"
                    alt="Smart Drone Napier"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Napier</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Agri-Tech</span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Hawke's Bay Orchards Deploy Automated Drone Crop Management
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    Unmanned flight networks coordinate ecological organic
                    spraying across commercial apple and grape farms.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    18 May 2026 • 3 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?fit=crop&w=150&h=150"
                      alt="Imogen Clay"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Imogen Clay</span>
                      <span className="publisher-title">
                        Corporate Reporter
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/fintech_hero.png"
                    alt="Queenstown Award Winner"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Queenstown</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Tourism</span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Boutique Alpine Eco-Lodge Claims Gold Medal for Carbon
                    Operations
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    Regional sustainability panels award luxury tourist
                    accommodation top honors for carbon capture and off-grid
                    performance.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    17 May 2026 • 2 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?fit=crop&w=150&h=150"
                      alt="Oliver Finch"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Oliver Finch</span>
                      <span className="publisher-title">
                        Energy &amp; Resources
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/sustainable_packaging.png"
                    alt="Taranaki Clean Energy"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Taranaki</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Clean Energy</span>
                  </span>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: "700",
                      lineHeight: "1.3",
                    }}
                  >
                    Energy developer proposes massive offshore wind farm project
                  </h3>
                  <p
                    style={{
                      fontSize: "0.92rem",
                      lineHeight: "1.5",
                      color: "var(--text-muted)",
                      margin: "0",
                    }}
                  >
                    Multi-gigawatt proposal submitted to central regulatory
                    tables to power domestic networks from west coast oceanic
                    winds.
                  </p>
                  <div
                    className="news-meta"
                    style={{
                      marginTop: "auto",
                      paddingTop: "12px",
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    16 May 2026 • 4 min read
                  </div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1517841905240-472988babdf9?fit=crop&w=150&h=150"
                      alt="Sophie Blackwood"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Sophie Blackwood</span>
                      <span className="publisher-title">
                        Retail &amp; Tourism
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            <div
              style={{ textAlign: "center", marginTop: "32px" }}
              className="fade-up"
            >
              <a className="btn btn-primary" href="#recent">
                View All Announcements
              </a>
            </div>
          </div>
        </section>

        <section className="section-shell bg-black" id="recent-cubes">
          <div className="container">
            <div className="section-header fade-up">
              <span className="section-eyebrow">Recent News</span>
              <h2 className="section-title">Recent business updates</h2>
              <p className="section-description">
                Follow the latest industry developments, key updates, and
                corporate milestones from growing New Zealand enterprises. These
                compact summaries keep you informed about active, local
                companies making notable impacts across the domestic economy.
              </p>
            </div>

            <div className="cube-grid">
              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/biotech_dunedin.png"
                    alt="Dunedin Lab News"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Dunedin</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Biotech</span>
                  </span>
                  <h3 className="cube-title">
                    Oceanic Lab Secures Major FDA Clearance
                  </h3>
                  <div className="cube-meta">25 May 2026 • 2 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?fit=crop&w=150&h=150"
                      alt="Alistair Vance"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Alistair Vance</span>
                      <span className="publisher-title">Senior Analyst</span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/sustainable_packaging.png"
                    alt="Waikato Eco packaging"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Hamilton</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Manufacturing</span>
                  </span>
                  <h3 className="cube-title">
                    Manufacturer Shifts to Plant-Based Packing
                  </h3>
                  <div className="cube-meta">24 May 2026 • 3 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?fit=crop&w=150&h=150"
                      alt="Eleanor Sterling"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Eleanor Sterling</span>
                      <span className="publisher-title">
                        Editorial Director
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img src="/assets/agri_tech.png" alt="Nelson Hops Farming" />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Nelson</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Agriculture</span>
                  </span>
                  <h3 className="cube-title">
                    Organic Hops Collective Expands Outlets
                  </h3>
                  <div className="cube-meta">23 May 2026 • 2 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?fit=crop&w=150&h=150"
                      alt="Callum Brookes"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Callum Brookes</span>
                      <span className="publisher-title">Technology Desk</span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/saas_funding.png"
                    alt="Wellington SaaS Meeting"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Wellington</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">SaaS</span>
                  </span>
                  <h3 className="cube-title">
                    Logistics Startup secures £10m capital
                  </h3>
                  <div className="cube-meta">22 May 2026 • 4 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?fit=crop&w=150&h=150"
                      alt="Fiona Kingsley"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Fiona Kingsley</span>
                      <span className="publisher-title">
                        Financial Correspondent
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/sustainable_packaging.png"
                    alt="Auckland E-commerce"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Auckland</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">E-commerce</span>
                  </span>
                  <h3 className="cube-title">
                    Fashion Retailer Launches Circular Hub
                  </h3>
                  <div className="cube-meta">21 May 2026 • 3 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?fit=crop&w=150&h=150"
                      alt="Gareth Sinclair"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Gareth Sinclair</span>
                      <span className="publisher-title">Regional Editor</span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/agri_tech.png"
                    alt="Christchurch Soil Sensors"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Christchurch</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Agri-Tech</span>
                  </span>
                  <h3 className="cube-title">
                    Canterbury Farms Deploy AI Soil Analysis
                  </h3>
                  <div className="cube-meta">20 May 2026 • 2 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?fit=crop&w=150&h=150"
                      alt="Harriet Pemberton"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Harriet Pemberton</span>
                      <span className="publisher-title">
                        Agri-Business Desk
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/fintech_hero.png"
                    alt="Queenstown Eco Lodge"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Queenstown</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Tourism</span>
                  </span>
                  <h3 className="cube-title">
                    Alpine Eco-Lodge Wins Top Carbon Award
                  </h3>
                  <div className="cube-meta">19 May 2026 • 3 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?fit=crop&w=150&h=150"
                      alt="Rupert Thorne"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Rupert Thorne</span>
                      <span className="publisher-title">Chief Editor</span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/fintech_hero.png"
                    alt="Tauranga Electric Crane"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Tauranga</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Maritime</span>
                  </span>
                  <h3 className="cube-title">
                    Port Installs Electric Crane Infrastructure
                  </h3>
                  <div className="cube-meta">18 May 2026 • 2 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?fit=crop&w=150&h=150"
                      alt="Imogen Clay"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Imogen Clay</span>
                      <span className="publisher-title">
                        Corporate Reporter
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/biotech_dunedin.png"
                    alt="Rotorua Geothermal Spa"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Rotorua</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Geothermal</span>
                  </span>
                  <h3 className="cube-title">
                    Spa Resorts Expand Clean Heat Network
                  </h3>
                  <div className="cube-meta">17 May 2026 • 3 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?fit=crop&w=150&h=150"
                      alt="Oliver Finch"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Oliver Finch</span>
                      <span className="publisher-title">
                        Energy &amp; Resources
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/saas_funding.png"
                    alt="Freight Hub Palmerston North"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Palmerston North</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Logistics</span>
                  </span>
                  <h3 className="cube-title">
                    Freight Depot Digitises Canterbury Links
                  </h3>
                  <div className="cube-meta">16 May 2026 • 4 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1517841905240-472988babdf9?fit=crop&w=150&h=150"
                      alt="Sophie Blackwood"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Sophie Blackwood</span>
                      <span className="publisher-title">
                        Retail &amp; Tourism
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/agri_tech.png"
                    alt="Napier Organic Facility"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Napier</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Horticulture</span>
                  </span>
                  <h3 className="cube-title">
                    Hawke's Bay Growers Open Organic Facility
                  </h3>
                  <div className="cube-meta">15 May 2026 • 2 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?fit=crop&w=150&h=150"
                      alt="Victoria Sterling"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Victoria Sterling</span>
                      <span className="publisher-title">
                        Sustainability Editor
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="cube-card fade-up">
                <div className="cube-image-wrapper">
                  <img
                    src="/assets/saas_funding.png"
                    alt="Wanaka Solar Resorts"
                  />
                </div>
                <div className="cube-body">
                  <span className="cube-kicker">
                    <span className="kicker-location">Wanaka</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Renewable Energy</span>
                  </span>
                  <h3 className="cube-title">
                    Solar Initiative Powers Alpine Resorts
                  </h3>
                  <div className="cube-meta">14 May 2026 • 3 min read</div>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?fit=crop&w=150&h=150"
                      alt="Simon Pendelton"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Simon Pendelton</span>
                      <span className="publisher-title">APAC Markets</span>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="section-shell bg-white" id="featured">
          <div className="container">
            <div className="section-header fade-up">
              <span className="section-eyebrow">Featured Releases</span>
              <h2 className="section-title">
                Featured business announcements.
              </h2>
              <p className="section-description">
                Discover the most significant corporate expansions, funding
                milestones, and strategic partnerships shaping the domestic
                economy. Our featured layout ensures your brand is positioned as
                a credible industry authority that journalists, investors, and
                search engines trust.
              </p>
            </div>

            <div className="featured-layout fade-up">
              <article className="featured-story">
                <div
                  className="featured-image-wrapper"
                  style={{
                    borderRadius: "var(--radius-md)",
                    overflow: "hidden",
                    marginBottom: "24px",
                    height: "280px",
                    width: "100%",
                  }}
                >
                  <img
                    src="/assets/saas_funding.png"
                    alt="Wellington Corporate Boardroom"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <span className="news-kicker">
                  <span className="kicker-location">Wellington</span>
                  <span className="kicker-separator">/</span>
                  <span className="kicker-category">SaaS Expansion</span>
                </span>
                <h3>
                  Enterprise Software Provider Secures £10m to Scale APAC
                  Operations
                </h3>
                <p>
                  Wellington-based workplace logistics startup announces major
                  growth capital round to expand engineering teams and establish
                  a secondary regional headquarters in Auckland.
                </p>
                <div className="news-meta">
                  <span>25 May 2026</span>
                  <span>SaaS</span>
                  <span>Expansion</span>
                  <span>3 min read</span>
                </div>
                <div className="publisher-profile">
                  <img
                    className="publisher-avatar"
                    src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?fit=crop&w=150&h=150"
                    alt="Eleanor Sterling"
                  />
                  <div className="publisher-info">
                    <span className="publisher-name">Eleanor Sterling</span>
                    <span className="publisher-title">Editorial Director</span>
                  </div>
                </div>
              </article>

              <div className="featured-sidebar">
                <article className="featured-card sidebar-card-flex fade-up">
                  <div className="sidebar-thumb-wrapper">
                    <img
                      src="/assets/agri_tech.png"
                      alt="AI Soil Analysis Canterbury"
                    />
                  </div>
                  <div
                    style={{
                      flexGrow: "1",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <span className="news-kicker">
                      <span className="kicker-location">Christchurch</span>
                      <span className="kicker-separator">/</span>
                      <span className="kicker-category">Agri-Tech</span>
                    </span>
                    <h4>
                      Primary Producer Implements AI Soil Analysis Across
                      Canterbury Farms
                    </h4>
                    <p>
                      Innovative farm-tech solution rolls out smart soil sensors
                      to reduce water consumption by 35 per cent.
                    </p>
                    <div
                      className="publisher-profile"
                      style={{
                        marginTop: "auto",
                        paddingTop: "8px",
                        borderTop: "1px solid var(--border-color)",
                      }}
                    >
                      <img
                        className="publisher-avatar"
                        src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?fit=crop&w=150&h=150"
                        alt="Harriet Pemberton"
                        style={{
                          width: "28px",
                          height: "28px",
                          borderWidth: "1px",
                        }}
                      />
                      <div className="publisher-info">
                        <span
                          className="publisher-name"
                          style={{ fontSize: "0.8rem" }}
                        >
                          Harriet Pemberton
                        </span>
                        <span
                          className="publisher-title"
                          style={{ fontSize: "0.68rem" }}
                        >
                          Agri-Business Desk
                        </span>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="featured-card sidebar-card-flex fade-up">
                  <div className="sidebar-thumb-wrapper">
                    <img
                      src="/assets/sustainable_packaging.png"
                      alt="Waikato Sustainable Warehouse"
                    />
                  </div>
                  <div
                    style={{
                      flexGrow: "1",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <span className="news-kicker">
                      <span className="kicker-location">Auckland</span>
                      <span className="kicker-separator">/</span>
                      <span className="kicker-category">E-commerce</span>
                    </span>
                    <h4>
                      Boutique Auckland Retailer Merges with Regional Logistics
                      Network
                    </h4>
                    <p>
                      Strategic integration promises same-day delivery options
                      across both North and South Island main centres.
                    </p>
                    <div
                      className="publisher-profile"
                      style={{
                        marginTop: "auto",
                        paddingTop: "8px",
                        borderTop: "1px solid var(--border-color)",
                      }}
                    >
                      <img
                        className="publisher-avatar"
                        src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?fit=crop&w=150&h=150"
                        alt="Gareth Sinclair"
                        style={{
                          width: "28px",
                          height: "28px",
                          borderWidth: "1px",
                        }}
                      />
                      <div className="publisher-info">
                        <span
                          className="publisher-name"
                          style={{ fontSize: "0.8rem" }}
                        >
                          Gareth Sinclair
                        </span>
                        <span
                          className="publisher-title"
                          style={{ fontSize: "0.68rem" }}
                        >
                          Regional Editor
                        </span>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="featured-card sidebar-card-flex fade-up">
                  <div className="sidebar-thumb-wrapper">
                    <img
                      src="/assets/fintech_hero.png"
                      alt="Deepwater Port Tauranga"
                    />
                  </div>
                  <div
                    style={{
                      flexGrow: "1",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <span className="news-kicker">
                      <span className="kicker-location">Tauranga</span>
                      <span className="kicker-separator">/</span>
                      <span className="kicker-category">Maritime</span>
                    </span>
                    <h4>
                      Deepwater Port Developer Announces Carbon-Neutral Terminal
                      Upgrades
                    </h4>
                    <p>
                      Infrastructure project to leverage local green hydrogen
                      sources for container moving equipment.
                    </p>
                    <div
                      className="publisher-profile"
                      style={{
                        marginTop: "auto",
                        paddingTop: "8px",
                        borderTop: "1px solid var(--border-color)",
                      }}
                    >
                      <img
                        className="publisher-avatar"
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?fit=crop&w=150&h=150"
                        alt="Imogen Clay"
                        style={{
                          width: "28px",
                          height: "28px",
                          borderWidth: "1px",
                        }}
                      />
                      <div className="publisher-info">
                        <span
                          className="publisher-name"
                          style={{ fontSize: "0.8rem" }}
                        >
                          Imogen Clay
                        </span>
                        <span
                          className="publisher-title"
                          style={{ fontSize: "0.68rem" }}
                        >
                          Corporate Reporter
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section className="section-shell bg-navy" id="sectors">
          <div className="container">
            <div
              className="section-header fade-up"
              style={{ marginBottom: "24px" }}
            >
              <span className="section-eyebrow">Directories</span>
              <h2 className="section-title">
                Explore New Zealand's business index.
              </h2>
              <p className="section-description">
                Browse recent business announcements organised by industry
                sectors, commercial cities, and regional areas across the
                country.
              </p>
            </div>

            <div className="listicle-columns-grid">
              <div className="listicle-group fade-up">
                <h3>💼 Browse by Industry</h3>
                <ul className="listicle-list two-col">
                  <li>
                    <a href="#sectors" className="listicle-link">
                      💼 Business
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      💻 Technology
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      💰 Finance
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🏢 Real Estate
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🏗️ Construction
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🏥 Health
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🎓 Education
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🏔️ Tourism
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🚛 Transport
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🌾 Agriculture
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🚜 Farming
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🛍️ Retail
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📣 Marketing
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📡 Communications
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🔌 Software
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🏛️ Government
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      ⚡ Energy
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🌱 Environment
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📰 Media
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🎬 Entertainment
                    </a>
                  </li>
                </ul>
              </div>

              <div className="listicle-group fade-up">
                <h3>📍 Browse by Cities</h3>
                <ul className="listicle-list scrollable-directory">
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Auckland
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Wellington
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Christchurch
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Hamilton
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Dunedin
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Tauranga
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Napier
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Palmerston North
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Invercargill
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Rotorua
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Queenstown
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Wanaka
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      📍 Taupo
                    </a>
                  </li>
                </ul>
              </div>

              <div className="listicle-group fade-up">
                <h3>🗺️ Browse by Regions</h3>
                <ul className="listicle-list scrollable-directory">
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Waikato
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Canterbury
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Northland
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Bay of Plenty
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Taranaki
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Hawke's Bay
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Manawatu
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Gisborne
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Tasman
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Nelson
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ West Coast
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Otago
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Southland
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Fiordland
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Bay of Islands
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Coromandel
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Marlborough
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Kaikoura
                    </a>
                  </li>
                  <li>
                    <a href="#sectors" className="listicle-link">
                      🗺️ Akaroa
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="section-shell bg-white" id="why-us">
          <div className="container">
            <div className="section-header fade-up">
              <span className="section-eyebrow">Why The Press Release?</span>
              <h2 className="section-title">
                Not Just News. Business Visibility With Purpose.
              </h2>
              <p className="section-description">
                <strong>The Press Release</strong> is a professional publishing
                platform created for New Zealand businesses. It is designed to
                host company announcements, product launches, awards,
                partnerships, milestones, events, and brand updates on a
                search-optimised media hub.
              </p>
            </div>

            <div className="trust-cards">
              <div className="trust-card fade-up">
                <div className="trust-icon">📄</div>
                <h3>Professional Publishing</h3>
                <p>
                  Share your business updates and milestones in a polished,
                  editorial format. We structure your copy with proper
                  typography and alignment to ensure your brand stands out
                  online.
                </p>
              </div>
              <div className="trust-card fade-up">
                <div className="trust-icon">🇳🇿</div>
                <h3>Built for NZ Businesses</h3>
                <p>
                  Created specifically for local companies, service providers,
                  agencies, startups, and growing brands. Our domestic focus
                  ensures your updates reach relevant local audiences,
                  journalists, and regional directories.
                </p>
              </div>
              <div className="trust-card fade-up">
                <div className="trust-icon">🔍</div>
                <h3>Visibility-Focused</h3>
                <p>
                  Support your online presence with structured, searchable
                  business content. By placing your brand mentions in high-value
                  contexts, we help search engines index and rank your updates
                  quickly.
                </p>
              </div>
            </div>

            <div
              style={{ textAlign: "center", marginTop: "48px" }}
              className="fade-up"
            >
              <a className="btn btn-primary btn-icon" href="#submit">
                Get Started Now
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6 12L10 8L6 4"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </a>
            </div>
          </div>
        </section>

        <section className="section-shell bg-black" id="recent">
          <div className="container">
            <div className="section-header fade-up">
              <span className="section-eyebrow">Recent Releases</span>
              <h2 className="section-title">
                Recent business updates from around the country.
              </h2>
              <p className="section-description">
                Stay connected with real-time corporate updates from active
                local companies. Covering green-energy advances, regional
                expansions, and biotechnology trials, these announcements
                showcase the diverse enterprises leading New Zealand's economic
                landscape today.
              </p>
            </div>

            <div className="news-grid">
              <article
                className="news-card highlight fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  background: "var(--brand-deep-navy)",
                  border: "1.5px solid rgba(255, 255, 255, 0.1)",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/biotech_dunedin.png"
                    alt="Biotechnology Lab Dunedin"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "28px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Dunedin</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Biotechnology</span>
                  </span>
                  <h3 style={{ color: "white" }}>
                    Oceanic Lab Secures FDA Approval for Seaweed-Based Medical
                    Dressing
                  </h3>
                  <p style={{ color: "white" }}>
                    Marine biotech team prepares Dunedin facility for
                    international exports following successful clinical trials
                    in Wellington.
                  </p>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?fit=crop&w=150&h=150"
                      alt="Victoria Sterling"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Victoria Sterling</span>
                      <span className="publisher-title">
                        Sustainability Editor
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/sustainable_packaging.png"
                    alt="Sustainable Warehouse Waikato"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "28px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Hamilton</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">
                      Sustainable Packaging
                    </span>
                  </span>
                  <h3>
                    Waikato Manufacturer Shifts Entire Production to Plant-Based
                    Raw Materials
                  </h3>
                  <p>
                    Pioneering packaging supplier removes all fossil-fuel
                    plastics from its domestic supply chains starting this
                    winter.
                  </p>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?fit=crop&w=150&h=150"
                      alt="Simon Pendelton"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Simon Pendelton</span>
                      <span className="publisher-title">APAC Markets</span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/agri_tech.png"
                    alt="Agri-tech crops Canterbury"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "28px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Nelson</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Artisan Food</span>
                  </span>
                  <h3>
                    Organic Juicing Collective Expands Distribution to 120
                    Retail Outlets
                  </h3>
                  <p>
                    Local orchard partnership guarantees fair pricing for South
                    Island fruit growers while scaling manufacturing output.
                  </p>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?fit=crop&w=150&h=150"
                      alt="Alistair Vance"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Alistair Vance</span>
                      <span className="publisher-title">Senior Analyst</span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/fintech_hero.png"
                    alt="Alpine Eco Lodge Queenstown"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "28px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Queenstown</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Tourism</span>
                  </span>
                  <h3>
                    Boutique Alpine Eco-Lodge Claims Gold Medal for Carbon
                    Operations
                  </h3>
                  <p>
                    Regional sustainability panels award luxury tourist
                    accommodation top honors for carbon capture and off-grid
                    performance.
                  </p>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?fit=crop&w=150&h=150"
                      alt="Eleanor Sterling"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Eleanor Sterling</span>
                      <span className="publisher-title">
                        Editorial Director
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/agri_tech.png"
                    alt="Apple Orchards Spraying Napier"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "28px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Napier</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Agri-Tech</span>
                  </span>
                  <h3>
                    Hawke's Bay Orchards Deploy Automated Drone Crop Management
                  </h3>
                  <p>
                    Unmanned flight networks coordinate ecological organic
                    spraying across commercial apple and grape farms.
                  </p>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?fit=crop&w=150&h=150"
                      alt="Callum Brookes"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Callum Brookes</span>
                      <span className="publisher-title">Technology Desk</span>
                    </div>
                  </div>
                </div>
              </article>

              <article
                className="news-card fade-up"
                style={{
                  padding: "0",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{ height: "180px", width: "100%", overflow: "hidden" }}
                >
                  <img
                    src="/assets/sustainable_packaging.png"
                    alt="Offshore Wind Project Taranaki"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: "28px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    flexGrow: "1",
                  }}
                >
                  <span className="news-kicker">
                    <span className="kicker-location">Taranaki</span>
                    <span className="kicker-separator">/</span>
                    <span className="kicker-category">Clean Energy</span>
                  </span>
                  <h3>
                    Energy Developer Proposes Massive Offshore Wind Farm Project
                  </h3>
                  <p>
                    Multi-gigawatt proposal submitted to central regulatory
                    tables to power domestic networks from west coast oceanic
                    winds.
                  </p>
                  <div className="publisher-profile">
                    <img
                      className="publisher-avatar"
                      src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?fit=crop&w=150&h=150"
                      alt="Fiona Kingsley"
                    />
                    <div className="publisher-info">
                      <span className="publisher-name">Fiona Kingsley</span>
                      <span className="publisher-title">
                        Financial Correspondent
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            <div className="stats-grid fade-up" style={{ marginTop: "56px" }}>
              <div className="stats-card">
                <div className="stats-number">4200+</div>
                <div className="stats-label">NZ Syndication Channels</div>
              </div>
              <div className="stats-card">
                <div className="stats-number">99.8%</div>
                <div className="stats-label">Search Indexing Rate</div>
              </div>
              <div className="stats-card">
                <div className="stats-number">24/7</div>
                <div className="stats-label">Newsdesk Support</div>
              </div>
              <div className="stats-card">
                <div className="stats-number">15+</div>
                <div className="stats-label">Sectors Supported</div>
              </div>
            </div>
          </div>
        </section>

        {/* <section className="section-shell bg-cream" id="process">
          <div className="container">
            <div className="section-header fade-up">
              <span className="section-eyebrow">Simple Process</span>
              <h2 className="section-title">How it works</h2>
              <p className="section-description">
                Publishing your business announcement is incredibly
                straightforward. Our editorial team handles the formatting,
                structural markup, and indexing optimisation, allowing you to
                focus entirely on sharing your story with the public.
              </p>
            </div>

            <div className="process-cards-grid">
              <div className="process-card fade-up">
                <div className="process-card-header">
                  <span className="step-label">STEP</span>
                  <span className="step-number">01</span>
                </div>
                <h3>Submit Your Announcement</h3>
                <p>
                  Use our secure submission form to upload your drafted press
                  release, corporate assets, and contact details. Our team
                  accepts drafts in standard document formats for quick
                  processing.
                </p>
              </div>

              <div className="process-card fade-up">
                <div className="process-card-header">
                  <span className="step-label">STEP</span>
                  <span className="step-number">02</span>
                </div>
                <h3>Professional Review & Formatting</h3>
                <p>
                  Our experienced Wellington newsdesk reviews your draft. We
                  apply proper HTML styling, optimise search tags, and ensure
                  your brand mentions sit in high-value, relevant contexts.
                </p>
              </div>

              <div className="process-card fade-up">
                <div className="process-card-header">
                  <span className="step-label">STEP</span>
                  <span className="step-number">03</span>
                </div>
                <h3>Guaranteed Search Indexing</h3>
                <p>
                  We distribute your announcement across our NZ publishing
                  network. Your press release is indexed in search engines
                  within hours, creating a permanent, credible digital record
                  for your brand.
                </p>
              </div>
            </div>

            <div
              style={{ textAlign: "center", marginTop: "48px" }}
              className="fade-up"
            >
              <a className="btn btn-primary btn-icon" href="#submit">
                Submit Your First Announcement
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6 12L10 8L6 4"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </a>
            </div>
          </div>
        </section> */}

        <section className="section-shell" id="process-redesign">
          <div className="container">
            <div className="section-header fade-up">
              <span className="section-eyebrow">Simple Process </span>
              <h2 className="section-title">How it works</h2>
              <p className="section-description">
                Publishing your business announcement is incredibly
                straightforward. Our editorial team handles the formatting,
                structural markup, and indexing optimisation, allowing you to
                focus entirely on sharing your story with the public.
              </p>
            </div>

            <div className="process-grid-new">
              
              {/* Step 1 */}
              <div className="process-card-new fade-up">
                <div className="process-card-new-bg step-1"></div>
                <div className="process-card-new-content">
                  <div className="process-card-new-badge step-1">
                    <span className="process-card-new-badge-text">STEP</span>
                    <span className="process-card-new-badge-number">01</span>
                  </div>
                  <h3 className="process-card-new-title">Submit Your Announcement</h3>
                  <p className="process-card-new-desc">Use our secure submission form to upload your drafted press release, corporate assets, and contact details. Our team accepts drafts in standard document formats for quick processing.</p>
                </div>
              </div>
              
              {/* Step 2 */}
              <div className="process-card-new fade-up" style={{ transitionDelay: '100ms' }}>
                <div className="process-card-new-bg step-2"></div>
                <div className="process-card-new-content">
                  <div className="process-card-new-badge step-2">
                    <span className="process-card-new-badge-text">STEP</span>
                    <span className="process-card-new-badge-number">02</span>
                  </div>
                  <h3 className="process-card-new-title">Professional Review & Formatting</h3>
                  <p className="process-card-new-desc">Our experienced Wellington newsdesk reviews your draft. We apply proper HTML styling, optimise search tags, and ensure your brand mentions sit in high-value, relevant contexts.</p>
                </div>
              </div>
              
              {/* Step 3 */}
              <div className="process-card-new fade-up" style={{ transitionDelay: '200ms' }}>
                <div className="process-card-new-bg step-3"></div>
                <div className="process-card-new-content">
                  <div className="process-card-new-badge step-3">
                    <span className="process-card-new-badge-text">STEP</span>
                    <span className="process-card-new-badge-number">03</span>
                  </div>
                  <h3 className="process-card-new-title">Guaranteed Search Indexing</h3>
                  <p className="process-card-new-desc">We distribute your announcement across our NZ publishing network. Your press release is indexed in search engines within hours, creating a permanent, credible digital record for your brand.</p>
                </div>
              </div>

            </div>

            <div style={{ textAlign: "center", marginTop: "48px" }} className="fade-up">
              <a className="btn btn-primary btn-icon" href="#submit">
                Submit Your First Announcement
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M6 12L10 8L6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </a>
            </div>
          </div>
        </section>

        {/* <section className="section-shell bg-navy" id="value-prop">
          <div className="container">
            <div className="section-header fade-up">
              <span className="section-eyebrow">Value Proposition</span>
              <h2 className="section-title">
                Built for Maximum Search Visibility & Credibility.
              </h2>
              <p className="section-description">
                Discover how our technical publishing standards, semantic entity
                linkage, and verified syndication channels establish
                high-authority digital citations. We ensure that search engine
                crawlers actively index and trust your corporate updates to
                boost your organic footprint.
              </p>
            </div>

            <div className="benefits-grid">
              <div className="benefit-card fade-up">
                <div className="vector-3d-wrapper">
                  <svg
                    className="vector-3d-svg"
                    viewBox="0 0 100 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient
                        id="grad1"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop
                          offset="0%"
                          stop-color="var(--brand-royal-blue)"
                        />
                        <stop
                          offset="100%"
                          stop-color="var(--brand-secondary)"
                        />
                      </linearGradient>
                      <filter
                        id="shadow1"
                        x="-10%"
                        y="-10%"
                        width="120%"
                        height="120%"
                      >
                        <feDropShadow
                          dx="0"
                          dy="6"
                          stdDeviation="4"
                          flood-opacity="0.3"
                          flood-color="var(--brand-deep-navy)"
                        />
                      </filter>
                    </defs>
                    <g filter="url(#shadow1)">
                      <path
                        d="M50 15 L75 28 L50 41 L25 28 Z"
                        fill="url(#grad1)"
                        opacity="0.9"
                      />
                      <path
                        d="M25 28 L50 41 L50 60 L25 47 Z"
                        fill="var(--brand-royal-blue)"
                        opacity="0.8"
                      />
                      <path
                        d="M50 41 L75 28 L75 47 L50 60 Z"
                        fill="var(--brand-secondary)"
                        opacity="0.7"
                      />
                      <path
                        d="M25 55 L40 63 L25 71 L10 63 Z"
                        fill="url(#grad1)"
                        opacity="0.9"
                      />
                      <path
                        d="M10 63 L25 71 L25 82 L10 74 Z"
                        fill="var(--brand-royal-blue)"
                        opacity="0.8"
                      />
                      <path
                        d="M25 71 L40 63 L40 74 L25 82 Z"
                        fill="var(--brand-secondary)"
                        opacity="0.7"
                      />
                      <path
                        d="M75 55 L90 63 L75 71 L60 63 Z"
                        fill="url(#grad1)"
                        opacity="0.9"
                      />
                      <path
                        d="M60 63 L75 71 L75 82 L60 74 Z"
                        fill="var(--brand-royal-blue)"
                        opacity="0.8"
                      />
                      <path
                        d="M75 71 L90 63 L90 74 L75 82 Z"
                        fill="var(--brand-secondary)"
                        opacity="0.7"
                      />
                      <line
                        x1="50"
                        y1="41"
                        x2="25"
                        y2="63"
                        stroke="var(--brand-secondary)"
                        stroke-width="2"
                        stroke-dasharray="3,3"
                      />
                      <line
                        x1="50"
                        y1="41"
                        x2="75"
                        y2="63"
                        stroke="var(--brand-secondary)"
                        stroke-width="2"
                        stroke-dasharray="3,3"
                      />
                      <line
                        x1="25"
                        y1="71"
                        x2="75"
                        y2="71"
                        stroke="var(--brand-secondary)"
                        stroke-width="1.5"
                        stroke-dasharray="2,2"
                      />
                    </g>
                  </svg>
                </div>
                <h3>High-Authority Entity Linkage</h3>
                <p>
                  Search engines treat natural brand mentions alongside verified
                  regional entities as key signals of credibility. We group your
                  announcements by relevant kiwi industries to strengthen your
                  topical footprint across organic indexes.
                </p>
              </div>

              <div className="benefit-card fade-up">
                <div className="vector-3d-wrapper">
                  <svg
                    className="vector-3d-svg"
                    viewBox="0 0 100 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient
                        id="grad2"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop
                          offset="0%"
                          stop-color="var(--brand-royal-blue)"
                        />
                        <stop
                          offset="100%"
                          stop-color="var(--brand-secondary)"
                        />
                      </linearGradient>
                      <filter
                        id="shadow2"
                        x="-10%"
                        y="-10%"
                        width="120%"
                        height="120%"
                      >
                        <feDropShadow
                          dx="0"
                          dy="6"
                          stdDeviation="4"
                          flood-opacity="0.3"
                          flood-color="var(--brand-deep-navy)"
                        />
                      </filter>
                    </defs>
                    <g filter="url(#shadow2)">
                      <path
                        d="M30 20 L70 10 L85 45 L45 55 Z"
                        fill="url(#grad2)"
                        opacity="0.8"
                      />
                      <line
                        x1="42"
                        y1="23"
                        x2="65"
                        y2="17"
                        stroke="white"
                        stroke-width="3"
                        opacity="0.9"
                      />
                      <line
                        x1="47"
                        y1="32"
                        x2="73"
                        y2="26"
                        stroke="white"
                        stroke-width="3"
                        opacity="0.9"
                      />
                      <line
                        x1="52"
                        y1="41"
                        x2="78"
                        y2="35"
                        stroke="white"
                        stroke-width="3"
                        opacity="0.9"
                      />
                      <path
                        d="M35 50 L55 45 L65 65 L45 75 Z"
                        fill="var(--brand-deep-navy)"
                        opacity="0.95"
                        stroke="var(--brand-secondary)"
                        stroke-width="1.5"
                      />
                      <path
                        d="M45 53 L55 50 L50 63 L40 66 Z"
                        fill="var(--brand-secondary)"
                        opacity="0.9"
                      />
                    </g>
                  </svg>
                </div>
                <h3>Permanent Editorial Footprint</h3>
                <p>
                  Unlike temporary social media posts that disappear from
                  timelines in hours, publishing on our platform creates a
                  permanent, crawlable HTML page that serves as an enduring
                  citation for your growing enterprise.
                </p>
              </div>

              <div className="benefit-card fade-up">
                <div className="vector-3d-wrapper">
                  <svg
                    className="vector-3d-svg"
                    viewBox="0 0 100 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient
                        id="grad3"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop
                          offset="0%"
                          stop-color="var(--brand-royal-blue)"
                        />
                        <stop
                          offset="100%"
                          stop-color="var(--brand-secondary)"
                        />
                      </linearGradient>
                      <filter
                        id="shadow3"
                        x="-10%"
                        y="-10%"
                        width="120%"
                        height="120%"
                      >
                        <feDropShadow
                          dx="0"
                          dy="6"
                          stdDeviation="4"
                          flood-opacity="0.3"
                          flood-color="var(--brand-deep-navy)"
                        />
                      </filter>
                    </defs>
                    <g filter="url(#shadow3)">
                      <path
                        d="M50 35 L65 42 L50 49 L35 42 Z"
                        fill="url(#grad3)"
                      />
                      <path
                        d="M35 42 L50 49 L50 64 L35 57 Z"
                        fill="var(--brand-royal-blue)"
                        opacity="0.85"
                      />
                      <path
                        d="M50 49 L65 42 L65 57 L50 64 Z"
                        fill="var(--brand-secondary)"
                        opacity="0.75"
                      />
                      <ellipse
                        cx="50"
                        cy="50"
                        rx="30"
                        ry="15"
                        stroke="var(--brand-secondary)"
                        stroke-width="2"
                        opacity="0.8"
                        stroke-dasharray="6,4"
                      />
                      <ellipse
                        cx="50"
                        cy="50"
                        rx="42"
                        ry="21"
                        stroke="var(--brand-royal-blue)"
                        stroke-width="1.5"
                        opacity="0.5"
                      />
                      <path
                        d="M50 15 L55 25 L45 25 Z"
                        fill="var(--brand-secondary)"
                      />
                      <line
                        x1="50"
                        y1="25"
                        x2="50"
                        y2="35"
                        stroke="var(--brand-secondary)"
                        stroke-width="2"
                      />
                    </g>
                  </svg>
                </div>
                <h3>NZ Media Syndication</h3>
                <p>
                  We distribute your corporate announcements directly to our
                  verified network of domestic syndication channels. This
                  guarantees authentic domestic reach, boosting local search
                  relevance and reinforcing genuine business reputation online.
                </p>
              </div>

              <div className="benefit-card fade-up">
                <div className="vector-3d-wrapper">
                  <svg
                    className="vector-3d-svg"
                    viewBox="0 0 100 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient
                        id="grad4"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop
                          offset="0%"
                          stop-color="var(--brand-royal-blue)"
                        />
                        <stop
                          offset="100%"
                          stop-color="var(--brand-secondary)"
                        />
                      </linearGradient>
                      <filter
                        id="shadow4"
                        x="-10%"
                        y="-10%"
                        width="120%"
                        height="120%"
                      >
                        <feDropShadow
                          dx="0"
                          dy="6"
                          stdDeviation="4"
                          flood-opacity="0.3"
                          flood-color="var(--brand-deep-navy)"
                        />
                      </filter>
                    </defs>
                    <g filter="url(#shadow4)">
                      <path
                        d="M50 50 L80 62 L50 74 L20 62 Z"
                        fill="none"
                        stroke="var(--brand-royal-blue)"
                        stroke-width="1.5"
                        opacity="0.4"
                      />
                      <path
                        d="M50 50 L50 74"
                        stroke="var(--brand-royal-blue)"
                        stroke-width="1"
                        opacity="0.3"
                      />
                      <path
                        d="M35 56 L65 68"
                        stroke="var(--brand-royal-blue)"
                        stroke-width="1"
                        opacity="0.3"
                      />
                      <path
                        d="M50 35 L80 47 L50 59 L20 47 Z"
                        fill="none"
                        stroke="var(--brand-secondary)"
                        stroke-width="1.5"
                        opacity="0.6"
                      />
                      <path
                        d="M50 20 L80 32 L50 44 L20 32 Z"
                        fill="url(#grad4)"
                        opacity="0.85"
                      />
                      <path
                        d="M20 32 L50 44 L50 48 L20 36 Z"
                        fill="var(--brand-royal-blue)"
                        opacity="0.8"
                      />
                      <path
                        d="M50 44 L80 32 L80 36 L50 48 Z"
                        fill="var(--brand-secondary)"
                        opacity="0.7"
                      />
                    </g>
                  </svg>
                </div>
                <h3>Optimised Layout Structuring</h3>
                <p>
                  Our editors review every announcement draft to remove
                  formatting issues and insert structured semantic schema
                  markup. Your news is delivered in a highly readable,
                  search-optimised template that search bots love.
                </p>
              </div>

              <div className="benefit-card fade-up">
                <div className="vector-3d-wrapper">
                  <svg
                    className="vector-3d-svg"
                    viewBox="0 0 100 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient
                        id="grad5"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop
                          offset="0%"
                          stop-color="var(--brand-royal-blue)"
                        />
                        <stop
                          offset="100%"
                          stop-color="var(--brand-secondary)"
                        />
                      </linearGradient>
                      <filter
                        id="shadow5"
                        x="-10%"
                        y="-10%"
                        width="120%"
                        height="120%"
                      >
                        <feDropShadow
                          dx="0"
                          dy="6"
                          stdDeviation="4"
                          flood-opacity="0.3"
                          flood-color="var(--brand-deep-navy)"
                        />
                      </filter>
                    </defs>
                    <g filter="url(#shadow5)">
                      <path
                        d="M35 45 L65 30 L65 65 L35 55 Z"
                        fill="url(#grad5)"
                      />
                      <path
                        d="M20 42 L35 45 L35 55 L20 52 Z"
                        fill="var(--brand-deep-navy)"
                      />
                      <path
                        d="M72 32 A 4 8 0 0 1 72 63"
                        stroke="var(--brand-secondary)"
                        stroke-width="3"
                        stroke-linecap="round"
                        fill="none"
                      />
                      <path
                        d="M80 25 A 6 12 0 0 1 80 70"
                        stroke="var(--brand-secondary)"
                        stroke-width="2"
                        stroke-linecap="round"
                        fill="none"
                        opacity="0.6"
                      />
                    </g>
                  </svg>
                </div>
                <h3>Brand-Mentions Amplification</h3>
                <p>
                  Modern search algorithms reward brands that are discussed
                  naturally within helpful, informative contexts. By pairing
                  your announcements with rich local business details, we
                  increase your business’s general digital prominence.
                </p>
              </div>

              <div className="benefit-card fade-up">
                <div className="vector-3d-wrapper">
                  <svg
                    className="vector-3d-svg"
                    viewBox="0 0 100 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient
                        id="grad6"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop
                          offset="0%"
                          stop-color="var(--brand-royal-blue)"
                        />
                        <stop
                          offset="100%"
                          stop-color="var(--brand-secondary)"
                        />
                      </linearGradient>
                      <filter
                        id="shadow6"
                        x="-10%"
                        y="-10%"
                        width="120%"
                        height="120%"
                      >
                        <feDropShadow
                          dx="0"
                          dy="6"
                          stdDeviation="4"
                          flood-opacity="0.3"
                          flood-color="var(--brand-deep-navy)"
                        />
                      </filter>
                    </defs>
                    <g filter="url(#shadow6)">
                      <path
                        d="M50 15 L54 35 L74 39 L54 43 L50 63 L46 43 L26 39 L46 35 Z"
                        fill="url(#grad6)"
                      />
                      <path
                        d="M75 55 L77 65 L87 67 L77 69 L75 79 L73 69 L63 67 L73 65 Z"
                        fill="var(--brand-secondary)"
                        opacity="0.8"
                      />
                      <path
                        d="M25 55 L27 65 L37 67 L27 69 L25 79 L23 69 L13 67 L23 65 Z"
                        fill="var(--brand-royal-blue)"
                        opacity="0.8"
                      />

                      <circle cx="50" cy="39" r="4" fill="white" />
                      <circle cx="75" cy="67" r="3" fill="white" />
                      <circle cx="25" cy="67" r="3" fill="white" />
                      <line
                        x1="50"
                        y1="39"
                        x2="75"
                        y2="67"
                        stroke="var(--brand-secondary)"
                        stroke-width="1.5"
                        stroke-dasharray="2,2"
                      />
                      <line
                        x1="50"
                        y1="39"
                        x2="25"
                        y2="67"
                        stroke="var(--brand-secondary)"
                        stroke-width="1.5"
                        stroke-dasharray="2,2"
                      />
                    </g>
                  </svg>
                </div>
                <h3>AI Search &amp; LLM Readiness</h3>
                <p>
                  Modern search is AI-driven. By structuring your announcements
                  with clean semantic markup, we ensure your corporate news is
                  ingested by large language models (such as ChatGPT, Claude,
                  and Gemini) to rank in generative search answers.
                </p>
              </div>
            </div>

            <div
              style={{ textAlign: "center", marginTop: "48px" }}
              className="fade-up"
            >
              <a
                className="btn btn-icon"
                href="#submit"
                style={{
                  background: "var(--brand-secondary)",
                  borderColor: "var(--brand-secondary)",
                  color: "var(--brand-deep-navy)",
                  fontWeight: "800",
                }}
              >
                Maximise Your Search Presence
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6 12L10 8L6 4"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </a>
            </div>
          </div>
        </section> */}

        {/* --- Modern Value Proposition Section --- */}
        <section className="value-proposition" id="value-prop-modern" aria-labelledby="value-proposition-title">
    <div className="vp-shell">
      <div className="vp-header">
        <div>
          {/* <p className="vp-eyebrow">Value Proposition</p> */}
          <span className="section-eyebrow">Value Proposition </span>
          <h2 className="section-title" id="value-proposition-title">Built for Maximum Search Visibility &amp; Credibility.</h2>
        </div>
        <p className="section-description text-white">Discover how our technical publishing standards, semantic entity linkage, and verified syndication channels establish high-authority digital citations. We ensure that search engine crawlers actively index and trust your corporate updates to boost your organic footprint.</p>
      </div>

      <div className="vp-grid">
        <article className="vp-card">
          <div className="vp-card-inner">
            <div className="vp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 3 4 7l8 4 8-4-8-4Z"/><path d="m4 12 8 4 8-4"/><path d="m4 17 8 4 8-4"/></svg>
            </div>
            <h3>High-Authority Entity Linkage</h3>
            <p>Search engines treat natural brand mentions alongside verified regional entities as key signals of credibility. We group your announcements by relevant kiwi industries to strengthen your topical footprint across organic indexes.</p>
          </div>
        </article>

        <article className="vp-card">
          <div className="vp-card-inner">
            <div className="vp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M5 20V5a2 2 0 0 1 2-2h7l5 5v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>
            </div>
            <h3>Permanent Editorial Footprint</h3>
            <p>Unlike temporary social media posts that disappear from timelines in hours, publishing on our platform creates a permanent, crawlable HTML page that serves as an enduring citation for your growing enterprise.</p>
          </div>
        </article>

        <article className="vp-card">
          <div className="vp-card-inner">
            <div className="vp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 16 0"/><path d="M6 12a6 6 0 0 0 12 0"/><path d="M12 4v8"/><path d="m9 9 3 3 3-3"/><path d="M5 17h14"/></svg>
            </div>
            <h3>NZ Media Syndication</h3>
            <p>We distribute your corporate announcements directly to our verified network of domestic syndication channels. This guarantees authentic domestic reach, boosting local search relevance and reinforcing genuine business reputation online.</p>
          </div>
        </article>

        <article className="vp-card">
          <div className="vp-card-inner">
            <div className="vp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/><path d="M7 4v16"/><path d="M17 4v16"/></svg>
            </div>
            <h3>Optimised Layout Structuring</h3>
            <p>Our editors review every announcement draft to remove formatting issues and insert structured semantic schema markup. Your news is delivered in a highly readable, search-optimised template that search bots love.</p>
          </div>
        </article>

        <article className="vp-card">
          <div className="vp-card-inner">
            <div className="vp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M4 10v4"/><path d="M8 8v8"/><path d="M12 5v14"/><path d="M17 8a5 5 0 0 1 0 8"/><path d="M20 5a9 9 0 0 1 0 14"/></svg>
            </div>
            <h3>Brand-Mentions Amplification</h3>
            <p>Modern search algorithms reward brands that are discussed naturally within helpful, informative contexts. By pairing your announcements with rich local business details, we increase your business's general digital prominence.</p>
          </div>
        </article>

        <article className="vp-card">
          <div className="vp-card-inner">
            <div className="vp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 2 14.2 8.5 21 10.5 14.2 12.5 12 22 9.8 12.5 3 10.5 9.8 8.5 12 2Z"/><path d="M19 3v4"/><path d="M21 5h-4"/><path d="M5 16v3"/><path d="M6.5 17.5h-3"/></svg>
            </div>
            <h3>AI Search &amp; LLM Readiness</h3>
            <p>Modern search is AI-driven. By structuring your announcements with clean semantic markup, we ensure your corporate news is ingested by large language models (such as ChatGPT, Claude, and Gemini) to rank in generative search answers.</p>
          </div>
        </article>
      </div>

      <div className="vp-cta-wrap">
        <a className="btn btn-primary btn-icon"  href="mailto:news@pressrelease.co.nz">  Maximise Your Search Presence</a>
        {/* <a className="vp-cta" href="#">
          Maximise Your Search Presence
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
        </a> */}
      </div>
    </div>
  </section>

        <section className="section-shell bg-white" id="submit">
          <div className="container">
            <div
              className="section-header fade-up"
              style={{ marginBottom: "0" }}
            >
              <h2 className="section-title">
                Ready to share your business news?
              </h2>
              <p
                className="section-description"
                style={{
                  maxWidth: "700px",
                  margin: "0 auto 40px",
                }}
              >
                Submit your business announcement draft to our desk today. Our
                Wellington editors will review, format, and syndicate your press
                release across our premium, trusted search-optimised network,
                building lasting digital credibility.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                gap: "24px",
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              <a
                className="btn btn-secondary darkLineBtn"
                href="mailto:news@pressrelease.co.nz"
                style={{
                  background: "white",
                  color: "var(--brand-deep-navy)",
                  borderColor: "white",
                }}
              >
                Email the Newsdesk
              </a>
              <a
                className="btn btn-primary btn-icon"
               
                href="mailto:news@pressrelease.co.nz"
              >
                Start Your Submission
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <button
        className="back-to-top-btn"
        id="back-to-top"
        aria-label="Scroll back to top"
      >
        ↑
      </button>
    </>
  );
}
