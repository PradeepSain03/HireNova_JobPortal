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
 * Reusable, responsive footer styled with the app's purple theme on a light background.
 */
const FooterSection = ({ className = "" }) => {
  const year = new Date().getFullYear();

  return (
    <footer className={`border-t border-gray-100 bg-white ${className}`}>
      {/* soft accent bar */}
      <div
        className="h-1 w-full bg-gradient-to-r from-[#6A38C2]/30 via-[#7209b7]/30 to-[#F83002]/30"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <Link
              to="/"
              className="group inline-flex items-center gap-2.5 text-xl font-bold text-gray-900"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6A38C2] text-white shadow-sm shadow-[#6A38C2]/30 transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                Hire<span className="text-[#F83002]">Nova</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-gray-500">
              Find your dream job, hire great talent. Search, apply &amp; get
              hired with HireNova.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm text-gray-500">
              <li className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-[#6A38C2]/5 text-[#6A38C2]">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <a href="mailto:hello@hirenova.com" className="transition-colors hover:text-[#6A38C2]">
                  hello@hirenova.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-[#6A38C2]/5 text-[#6A38C2]">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <a href="tel:+15551234567" className="transition-colors hover:text-[#6A38C2]">
                  +1 (555) 123-4567
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-[#6A38C2]/5 text-[#6A38C2]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>San Francisco, CA</span>
              </li>
            </ul>
          </div>

          {/* Link columns */}
          {footerColumns.map((col) => (
            <div key={col.title}>
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">
                {col.title}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="inline-flex items-center text-sm text-gray-500 transition-all duration-200 hover:translate-x-0.5 hover:text-[#6A38C2]"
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
        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-gray-100 pt-4 accordion sm:flex-row">
          <p className="text-sm text-gray-500">
            © {year} <span className="font-medium text-gray-700">HireNova</span>. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-end">
            {socials.map(({ label, icon: Icon, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#6A38C2] hover:bg-[#6A38C2] hover:text-white"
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
