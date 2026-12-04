import React from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import {
  Facebook,
  Twitter,
  Linkedin,
  Instagram,
  Mail,
  Phone,
  MapPin,
  Briefcase,
} from "lucide-react";

const footerColumns = [
  {
    title: "For Job Seekers",
    links: [
      { label: "Browse Jobs", to: "/jobs" },
      { label: "Browse Companies", to: "/browse" },
      { label: "Create Account", to: "/signup" },
      { label: "My Profile", to: "/profile" },
    ],
  },
  {
    title: "For Employers",
    links: [
      { label: "Post a Job", to: "/admin/jobs/create" },
      { label: "Find Talent", to: "/admin/companies" },
      { label: "Employer Dashboard", to: "/admin/companies" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", to: "/" },
      { label: "Contact", to: "/" },
      { label: "Careers", to: "/jobs" },
      { label: "Blog", to: "/" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Center", to: "/" },
      { label: "Privacy Policy", to: "/" },
      { label: "Terms of Service", to: "/" },
    ],
  },
];

const socials = [
  { label: "Facebook", icon: Facebook, href: "https://facebook.com" },
  { label: "Twitter", icon: Twitter, href: "https://twitter.com" },
  { label: "LinkedIn", icon: Linkedin, href: "https://linkedin.com" },
  { label: "Instagram", icon: Instagram, href: "https://instagram.com" },
];

/**
 * Reusable, responsive footer styled with the app's purple theme.
 */
const FooterSection = ({ className = "" }) => {
  const year = new Date().getFullYear();

  return (
    <footer className={`mt-10 border-t border-gray-100 bg-white ${className}`}>
      <div className="mx-auto max-w-7xl px-4 py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <Link
              to="/"
              className="group inline-flex items-center gap-2 text-xl font-bold text-gray-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6A38C2] text-white transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                Job<span className="text-[#6A38C2]">Hunt</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-gray-500">
              Find your dream job, hire great talent. Search, apply &amp; get
              hired with Job Hunt.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm text-gray-500">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#6A38C2]" aria-hidden="true" />
                hello@jobhunt.com
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#6A38C2]" aria-hidden="true" />
                +1 (555) 123-4567
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#6A38C2]" aria-hidden="true" />
                San Francisco, CA
              </li>
            </ul>
          </div>

          {/* Link columns */}
          {footerColumns.map((col) => (
            <div key={col.title}>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-900">
                {col.title}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-gray-500 transition-colors hover:text-[#6A38C2]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-gray-100 pt-6 sm:flex-row">
          <p className="text-sm text-gray-500">
            © {year} Job Hunt. All rights reserved.
          </p>

          <div className="flex items-center gap-3">
            {socials.map(({ label, icon: Icon, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 text-gray-500 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#6A38C2] hover:bg-[#6A38C2] hover:text-white"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

FooterSection.propTypes = {
  className: PropTypes.string,
};

export default FooterSection;
