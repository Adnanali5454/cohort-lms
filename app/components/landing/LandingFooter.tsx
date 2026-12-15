"use client";

import Link from "next/link";
import { Github, Mail } from "lucide-react";

const footerLinks = {
  Product: [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Integrations", href: "#integrations" },
    { label: "Changelog", href: "/changelog" },
  ],
  Company: [
    { label: "About Us", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Careers", href: "/careers" },
    { label: "Contact", href: "/contact" },
  ],
  Resources: [
    { label: "Documentation", href: "/docs" },
    { label: "Help Center", href: "/help" },
    { label: "API Reference", href: "/api" },
    { label: "Status", href: "/status" },
  ],
  Legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Cookie Policy", href: "/cookies" },
    { label: "GDPR", href: "/gdpr" },
  ],
};

const socialLinks = [
  { icon: Github, href: "https://github.com/Adnanali5454", label: "GitHub" },
  { icon: Mail, href: "mailto:hello@example.com", label: "Email" },
];

export function LandingFooter() {
  return (
    <footer className="bg-white pt-24 pb-12 dark:bg-[#0a0a0a] border-t border-stone-200/60 dark:border-stone-800/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Main footer content */}
        <div className="grid gap-12 lg:grid-cols-6 lg:gap-8">
          {/* Brand column */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2 group">
               <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 text-white shadow-inner transition-transform group-hover:rotate-6 group-hover:scale-110">
                 <span className="font-bold font-mono">B</span>
               </div>
               <span className="text-2xl font-bold text-neutral-900 tracking-tight dark:text-neutral-100">
                 Cohort LMS <span className="text-stone-400 dark:text-stone-500">OS</span>
               </span>
            </Link>
            <p className="mt-6 max-w-sm text-base text-stone-600 leading-relaxed dark:text-stone-400">
              The complete learning management platform for modern organizations.
              Deliver cohort-based courses, track progress, and scale your training programs effortlessly.
            </p>
            {/* Social links */}
            <div className="mt-8 flex gap-3">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-stone-500 transition-all hover:bg-indigo-50 hover:text-indigo-600 dark:bg-stone-900 dark:text-stone-400 dark:hover:bg-indigo-900/30 dark:hover:text-indigo-400"
                    aria-label={social.label}
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                {category}
              </h3>
              <ul className="mt-6 space-y-4">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-base text-stone-500 transition-colors hover:text-indigo-600 dark:text-stone-400 dark:hover:text-indigo-400"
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
        <div className="mt-20 flex flex-col items-center justify-between border-t border-stone-200/60 pt-8 dark:border-stone-800/60 sm:flex-row">
          <p className="text-sm text-stone-500 dark:text-stone-400">
            &copy; {new Date().getFullYear()} Cohort LMS OS. All rights reserved.
          </p>
          <div className="mt-4 flex items-center gap-2 sm:mt-0 text-sm text-stone-500 dark:text-stone-400">
            <span>Built with care in India</span>
            <span className="text-rose-500 animate-pulse">❤️</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
