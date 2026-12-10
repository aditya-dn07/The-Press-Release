import Image from "next/image";

export default function Footer() {
  return (
    <footer className="site-footer" role="contentinfo">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <a
              className="footer-logo"
              href="#home"
              style={{ display: "inline-flex", background: "#ffffff", padding: "10px 14px", borderRadius: "10px", width: "210px" }}
            >
              <Image width={2172} height={724} src="/assets/logo-tpr.png" alt="The Press Release Logo" style={{ height: "60px", width: "auto" }} />
            </a>
            <p>Professional press release publishing for New Zealand businesses that want announcements to feel credible, searchable, and easy to share.</p>
          </div>

          <div className="footer-links-col">
            <h4>Release Categories</h4>
            <ul className="footer-links-list">
              <li><a className="footer-link" href="#">Business</a></li>
              <li><a className="footer-link" href="#">Technology</a></li>
              <li><a className="footer-link" href="#">Finance</a></li>
              <li><a className="footer-link" href="#">Real Estate</a></li>
              <li><a className="footer-link" href="#">Construction</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4>Platform</h4>
            <ul className="footer-links-list">
              <li><a className="footer-link" href="#featured">Featured Layouts</a></li>
              <li><a className="footer-link" href="#benefits">Why Us</a></li>
              <li><a className="footer-link" href="#submit">Submit a Release</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4>Quick Links</h4>
            <ul className="footer-links-list">
              <li><a className="footer-link" href="/contact">Contact</a></li>
              <li><a className="footer-link" href="/faqs">FAQs</a></li>
              <li><a className="footer-link" href="/terms">Terms</a></li>
              <li><a className="footer-link" href="/privacy">Privacy</a></li>
              <li><a className="footer-link" href="/editorial-guidelines">Editorial Guidelines</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>
            <span>&copy; 2026 The Press Release. All rights reserved.</span>
          </div>
          <div style={{ color: "var(--brand-secondary)", fontWeight: "700" }}>
            Designed in New Zealand
          </div>
        </div>
      </div>
    </footer>
  );
}
