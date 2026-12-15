"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { DarkModeToggle } from "@/app/components/DarkModeToggle";
import { motion, AnimatePresence } from "framer-motion";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "Testimonials", href: "#testimonials" },
  { label: "Blog", href: "/blog" },
];

export function LandingNav() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-4 sm:pt-6 px-4 pointer-events-none">
        <motion.nav
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className={`pointer-events-auto mx-auto flex w-full max-w-5xl items-center justify-between rounded-full border px-4 py-3 sm:px-6 transition-all duration-300 ${
            scrolled
              ? "border-stone-200/50 bg-white/70 backdrop-blur-xl shadow-lg shadow-stone-200/20 dark:border-stone-800/50 dark:bg-stone-950/70 dark:shadow-black/50"
              : "border-transparent bg-transparent"
          }`}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-1 group">
            <motion.div
              whileHover={{ rotate: 10, scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 text-white shadow-inner">
                <span className="font-bold font-mono">B</span>
              </div>
              <span className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                Cohort LMS
              </span>
              <span className="text-xl font-bold text-stone-400 dark:text-stone-500">
                OS
              </span>
            </motion.div>
          </Link>

          {/* Desktop navigation */}
          <div className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="relative text-sm font-medium text-stone-600 transition-colors hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100 group"
              >
                {link.label}
                <span className="absolute -bottom-1 left-0 h-0.5 w-0 bg-indigo-500 transition-all duration-300 ease-out group-hover:w-full dark:bg-indigo-400"></span>
              </Link>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 md:flex">
            <DarkModeToggle />
            <Link
              href="/login"
              className="text-sm font-medium text-stone-600 transition-colors hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100 px-3 py-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              Log in
            </Link>
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center gap-2 md:hidden">
            <DarkModeToggle />
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-full bg-stone-100 p-2 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </motion.button>
          </div>
        </motion.nav>
      </header>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed inset-x-4 top-24 z-40 origin-top rounded-3xl border border-stone-200 bg-white/90 p-6 shadow-2xl backdrop-blur-xl dark:border-stone-800 dark:bg-stone-900/90 md:hidden"
          >
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                {navLinks.map((link, i) => (
                  <motion.div
                    key={link.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <Link
                      href={link.href}
                      className="text-lg font-medium text-stone-600 transition-colors hover:text-indigo-600 dark:text-stone-300 dark:hover:text-indigo-400"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                ))}
              </div>
              <hr className="border-stone-200 dark:border-stone-800" />
              <div className="flex flex-col gap-4">
                <Link
                  href="/login"
                  className="rounded-xl border border-stone-200 px-4 py-3 text-center text-base font-medium text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-800"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Log in
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop for mobile menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-stone-900/20 backdrop-blur-sm dark:bg-black/40 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
