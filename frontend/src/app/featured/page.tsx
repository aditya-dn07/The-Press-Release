"use client";
import Image from "next/image";
import { useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const NewsCard = ({ data }: { data: (typeof allArticles)[number] }) => (
  <article className="news-card fade-up dynamic-news-card-inner">
    <div className="dynamic-news-card-image-wrapper">
      <Image
        width={1024}
        height={1024}
        src={data.image}
        alt={data.alt}
        className="dynamic-news-card-image"
      />
    </div>
    <div className="dynamic-news-card-content">
      <span className="news-kicker">
        <span className="kicker-location">{data.location}</span>
        <span className="kicker-separator">/</span>
        <span className="kicker-category">{data.category}</span>
      </span>
      <h3 className="dynamic-news-card-title">
        {data.title}
      </h3>
      <div className="news-meta dynamic-news-card-meta">
        {data.meta}
      </div>
      <div className="publisher-profile">
        <Image
          width={150}
          height={150}
          unoptimized
          className="publisher-avatar"
          src={data.avatar}
          alt={data.name}
        />
        <div className="publisher-info">
          <span className="publisher-name">{data.name}</span>
          <span className="publisher-title">{data.jobTitle}</span>
        </div>
      </div>
    </div>
  </article>
);

const allArticles = [
  {
    image: "/assets/sustainable_packaging.png",
    alt: "Auckland Data Centre",
    location: "Auckland",
    category: "Digital Infrastructure",
    title: "Data Centre Developer Opens Sustainable Carbon-Neutral Facility in South Auckland",
    meta: "24 May 2026 • 2 min read",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?fit=crop&w=150&h=150",
    name: "Eleanor Sterling",
    jobTitle: "Editorial Director"
  },
  {
    image: "/assets/fintech_hero.png",
    alt: "Telehealth Clinic",
    location: "Wellington",
    category: "Telehealth",
    title: "Healthcare Provider Partners with Regional Trusts to Serve Rural Communities",
    meta: "23 May 2026 • 3 min read",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?fit=crop&w=150&h=150",
    name: "Callum Brookes",
    jobTitle: "Technology Desk"
  },
  {
    image: "/assets/saas_funding.png",
    alt: "Retail Store Christchurch",
    location: "Christchurch",
    category: "Retail Technology",
    title: "Omnichannel E-commerce Platform Announces Physical Canterbury Hub",
    meta: "22 May 2026 • 2 min read",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?fit=crop&w=150&h=150",
    name: "Fiona Kingsley",
    jobTitle: "Financial Correspondent"
  },
  {
    image: "/assets/agri_tech.png",
    alt: "Smart Quality Control Hamilton",
    location: "Hamilton",
    category: "Smart Engineering",
    title: "Industrial Component Maker Deploys AI Quality Control Systems",
    meta: "21 May 2026 • 4 min read",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?fit=crop&w=150&h=150",
    name: "Gareth Sinclair",
    jobTitle: "Regional Editor"
  },
  {
    image: "/assets/biotech_dunedin.png",
    alt: "Marine Bio Lab Otago",
    location: "Dunedin",
    category: "Biotechnology",
    title: "Otago Biotech Lab Achieved Advanced Therapeutic Approval for Exports",
    meta: "20 May 2026 • 3 min read",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?fit=crop&w=150&h=150",
    name: "Harriet Pemberton",
    jobTitle: "Agri-Business Desk"
  },
  {
    image: "/assets/agri_tech.png",
    alt: "Hops agriculture nelson",
    location: "Nelson",
    category: "Sustainable Hops",
    title: "Cooperative secures regional packaging supply agreement",
    meta: "19 May 2026 • 2 min read",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?fit=crop&w=150&h=150",
    name: "Alistair Vance",
    jobTitle: "Senior Analyst"
  },
  {
    image: "/assets/saas_funding.png",
    alt: "Wellington SaaS Meeting",
    location: "Wellington",
    category: "SaaS",
    title: "Logistics Startup secures £10m capital",
    meta: "22 May 2026 • 4 min read",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?fit=crop&w=150&h=150",
    name: "Fiona Kingsley",
    jobTitle: "Financial Correspondent"
  },
  {
    image: "/assets/sustainable_packaging.png",
    alt: "Auckland E-commerce",
    location: "Auckland",
    category: "E-commerce",
    title: "Fashion Retailer Launches Circular Hub",
    meta: "21 May 2026 • 3 min read",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?fit=crop&w=150&h=150",
    name: "Gareth Sinclair",
    jobTitle: "Regional Editor"
  },
  {
    image: "/assets/agri_tech.png",
    alt: "Christchurch Soil Sensors",
    location: "Christchurch",
    category: "Agri-Tech",
    title: "Canterbury Farms Deploy AI Soil Analysis",
    meta: "20 May 2026 • 2 min read",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?fit=crop&w=150&h=150",
    name: "Harriet Pemberton",
    jobTitle: "Agri-Business Desk"
  }
];

export default function FeaturedPressReleases() {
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
      <main className="pt-24 pb-16 bg-white min-h-screen" style={{ paddingTop: "60px", paddingBottom: "80px" }}>
        <div className="container">
          <div className="section-header fade-up" style={{ textAlign: "center", marginBottom: "48px" }}>
            <span className="section-eyebrow">Newsroom</span>
            <h1 className="section-title" style={{ fontSize: "3rem", margin: "16px 0" }}>Featured Press Releases</h1>
            <p className="section-description" style={{ margin: "0 auto", maxWidth: "600px" }}>
              Explore hand-picked featured press releases from across New Zealand&apos;s top business sectors.
            </p>
          </div>

          <div className="list-grid-3x3">
            {allArticles.map((card, idx) => (
              <NewsCard key={idx} data={card} />
            ))}
          </div>

          {/* Pagination */}
          <div className="fade-up" style={{ display: "flex", justifyContent: "center", alignItems: "center", marginTop: "64px", gap: "16px" }}>
            <button className="btn btn-secondary" disabled style={{ opacity: 0.5, cursor: "not-allowed" }}>
              Previous
            </button>
            <div style={{ display: "flex", gap: "8px" }}>
              <button style={{ width: "40px", height: "40px", borderRadius: "50%", border: "1px solid #e9e8e8", background: "var(--accent-color)", color: "#b1b1b1", fontWeight: "bold", cursor: "pointer" }}>1</button>
              <button style={{ width: "40px", height: "40px", borderRadius: "50%", border: "1px solid var(--border-color)", background: "white", color: "var(--text-color)", fontWeight: "bold", cursor: "pointer" }}>2</button>
              <button style={{ width: "40px", height: "40px", borderRadius: "50%", border: "1px solid var(--border-color)", background: "white", color: "var(--text-color)", fontWeight: "bold", cursor: "pointer" }}>3</button>
            </div>
            <button className="btn btn-secondary" style={{ cursor: "pointer" }}>
              Next
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
