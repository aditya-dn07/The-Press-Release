"use client";
import { useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const locations = [
  "Auckland",
  "Wellington",
  "Christchurch",
  "Hamilton",
  "Dunedin",
  "Tauranga",
  "Napier",
  "Palmerston North",
  "Invercargill",
  "Rotorua",
  "Queenstown",
  "Wanaka",
  "Taupo",
  "Bay of Islands",
  "Coromandel",
  "Kaikoura",
  "Marlborough",
  "Akaroa",
  "Waikato",
  "Canterbury"
];

export default function LocationsPage() {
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
      <main className="pt-24 pb-16 bg-white min-h-screen" style={{ paddingTop: "120px", paddingBottom: "80px" }}>
        <div className="container">
          <div className="section-header fade-up" style={{ textAlign: "center", marginBottom: "48px" }}>
            <span className="section-eyebrow">Directories</span>
            <h1 className="section-title" style={{ fontSize: "3rem", margin: "16px 0" }}>Press Release Distribution By Locations</h1>
            <p className="section-description" style={{ margin: "0 auto", maxWidth: "600px" }}>
              Explore press release distribution by locations on The Press Release and discover local business news, events, and company updates.
            </p>
          </div>

          <div 
            className="fade-up" 
            style={{ 
              maxWidth: "1000px", 
              margin: "0 auto", 
              display: "grid", 
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", 
              columnGap: "64px" 
            }}
          >
            {locations.map((location, idx) => (
              <div 
                key={idx} 
                style={{ 
                  padding: "20px 0", 
                  borderBottom: "1px dotted #ccc", 
                  fontWeight: "bold", 
                  fontSize: "1.1rem", 
                  color: "#222" 
                }}
              >
                <a 
                  href="#" 
                  style={{ 
                    textDecoration: "none", 
                    color: "inherit",
                    display: "block",
                    width: "100%"
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.color = "var(--accent-color)")}
                  onMouseOut={(e) => (e.currentTarget.style.color = "inherit")}
                >
                  {location}
                </a>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
