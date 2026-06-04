export default function Footer() {
  return (
    <footer className="site-footer" role="contentinfo">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <a
              className="footer-logo"
              href="#home"
              style={{ display: "inline-flex", background: "#ffffff", padding: "10px 14px", borderRadius: "10px",width:"210px" }}
            >
              <img src="/assets/logo-tpr.png" alt="The Press Release Logo" style={{ height: "60px", width: "auto" }} />
            </a>
            <p>Professional press release publishing for New Zealand businesses that want announcements to feel credible, searchable, and easy to share.</p>
          </div>

          <div className="footer-links-col">
            <h4>Release Categories</h4>
            <ul className="footer-links-list">
              <li><a className="footer-link" href="#">Company News</a></li>
              <li><a className="footer-link" href="#">Partnerships</a></li>
              <li><a className="footer-link" href="#">Milestones</a></li>
              <li><a className="footer-link" href="#">Awards</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4>Platform</h4>
            <ul className="footer-links-list">
              <li><a className="footer-link" href="#featured">Featured Layouts</a></li>
              <li><a className="footer-link" href="#benefits">Why Publish</a></li>
              <li><a className="footer-link" href="#submit">Submit a Release</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4>Company</h4>
            <ul className="footer-links-list">
              <li><a className="footer-link" href="mailto:news@pressrelease.co.nz">Contact</a></li>
              <li><a className="footer-link" href="#">Terms</a></li>
              <li><a className="footer-link" href="#">Privacy</a></li>
              <li><a className="footer-link" href="#">Editorial Guidelines</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>
            <span>&copy; 2026 The Press Release. All rights reserved.</span>
          </div>
          <div style={{ color: "var(--brand-secondary)", fontWeight: "700" }}>
            Designed in New Zealand 🇳🇿
          </div>
        </div>
      </div>
    </footer>
  );
}
