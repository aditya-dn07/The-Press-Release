"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Header() {
  const pathname = usePathname() || "";

  return (
    <header className="site-header" id="site-header" role="banner">
      <div className="container nav-container">
        <a
          className="logo-container"
          href="#home"
          aria-label="The Press Release Homepage"
        >
          <Image
            width={2172}
            height={724}
            src="/assets/logo-tpr.png"
            alt="The Press Release Logo"
            style={{ height: "80px", width: "auto" }}
          />
        </a>

        <nav aria-label="Main Navigation Menu">
          <ul className="nav-menu">
            <li>
              <Link className={`nav-link ${pathname === '/' ? 'active' : ''}`} href="/">
                Home
              </Link>
            </li>
            {/* <li className="nav-item-dropdown">
              <a className="nav-link" href="#sectors">
                Industries <span className="chevron">▼</span>
              </a>
              <ul className="dropdown-menu grid-2col">
                <li>
                  <a className="dropdown-item" href="#industry-business">
                    Business
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-technology">
                    Technology
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-finance">
                    Finance
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-realestate">
                    Real Estate
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-construction">
                    Construction
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-health">
                    Health
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-education">
                    Education
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-tourism">
                    Tourism
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-transport">
                    Transport
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-agriculture">
                    Agriculture
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-farming">
                    Farming
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-retail">
                    Retail
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-marketing">
                    Marketing
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-communications">
                    Communications and IT
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-software">
                    Software
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-government">
                    Government
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-energy">
                    Energy
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-environment">
                    Environment
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-media">
                    Media
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#industry-entertainment">
                    Entertainment
                  </a>
                </li>
              </ul>
            </li> */}
            {/* <li className="nav-item-dropdown">
              <a className="nav-link" href="#recent">
                Locations <span className="chevron">▼</span>
              </a>
              <ul className="dropdown-menu grid-2col">
                <li>
                  <a className="dropdown-item" href="#location-auckland">
                    Auckland
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-wellington">
                    Wellington
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-christchurch">
                    Christchurch
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-hamilton">
                    Hamilton
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-dunedin">
                    Dunedin
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-tauranga">
                    Tauranga
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-napier">
                    Napier
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-palmerston">
                    Palmerston North
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-invercargill">
                    Invercargill
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-rotorua">
                    Rotorua
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-queenstown">
                    Queenstown
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-wanaka">
                    Wanaka
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-taupo">
                    Taupo
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-bayofislands">
                    Bay of Islands
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-coromandel">
                    Coromandel
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-kaikoura">
                    Kaikoura
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-marlborough">
                    Marlborough
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-akaroa">
                    Akaroa
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-waikato">
                    Waikato
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-canterbury">
                    Canterbury
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-northland">
                    Northland
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-bayofplenty">
                    Bay of Plenty
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-taranaki">
                    Taranaki
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-hawkesbay">
                    Hawke's Bay
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-manawatu">
                    Manawatu-Whanganui
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-gisborne">
                    Gisborne
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-tasman">
                    Tasman
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-nelson">
                    Nelson
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-westcoast">
                    West Coast
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-otago">
                    Otago
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-southland">
                    Southland
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="#location-fiordland">
                    Fiordland
                  </a>
                </li>
              </ul>
            </li> */}

            <li className="nav-item-dropdown">
              <a className={`nav-link ${['/press-releases', '/featured', '/industries', '/locations'].includes(pathname) ? 'active' : ''}`} href="/press-releases">
                Press release <span className="chevron">▼</span>
              </a>
              <ul className="dropdown-menu">
                <li>
                  <a className="dropdown-item" href="/press-releases">
                    All
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="/featured">
                    Featured
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="/industries">
                    By Industry
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="/locations">
                    By Location
                  </a>
                </li>


              </ul>
            </li>
            <li className="nav-item-dropdown">
              <a className={`nav-link ${['/how-it-works', '/why-us', '/editorial-guidelines', '/faqs'].includes(pathname) ? 'active' : ''}`} href="/why-us">
                About <span className="chevron">▼</span>
              </a>
              <ul className="dropdown-menu">
                <li>
                  <a className="dropdown-item" href="/how-it-works">
                    How It Works
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="/why-us">
                    Why Us
                  </a>
                </li>
                <li>
                  <a className="dropdown-item" href="/editorial-guidelines">
                    Editorial Guidelines
                  </a>
                </li>

                <li>
                  <a className="dropdown-item" href="/faqs">
                    FAQs
                  </a>
                </li>
              </ul>
            </li>
            <li>
              <a className={`nav-link ${pathname === '/pricing' ? 'active' : ''}`} href="/pricing">
                Pricing
              </a>
            </li>
            <li>
              <a className={`nav-link ${pathname === '/contact' ? 'active' : ''}`} href="/contact">
                Contact
              </a>
            </li>
            <li>
              <a className="nav-link" href="#login" style={{ color: "var(--brand-primary)", fontWeight: "600" }}>
                Login
              </a>
            </li>
          </ul>
        </nav>

        <div className="nav-actions">
          <a className="btn btn-primary" href="#submit" style={{ color: "white" }}>
            Submit Press Release
          </a>
          <button
            className="menu-trigger"
            id="mobile-menu-trigger"
            aria-label="Toggle mobile menu"
          >
            <span></span>
          </button>
        </div>
      </div>
    </header>
  );
}
