"use client";

import { ArrowRight, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

export function LandingHero() {
  return (
    <section className="relative min-h-screen overflow-hidden bg-[#fafafa] pt-32 pb-20 dark:bg-[#0a0a0a]">
      {/* Abstract Bubbly Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            borderRadius: ["20%", "40%", "20%"]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-[20%] -left-[10%] h-[600px] w-[600px] rounded-full bg-purple-200/50 mix-blend-multiply blur-3xl dark:bg-purple-900/20 dark:mix-blend-screen"
        />
        <motion.div
          animate={{
            scale: [1, 1.5, 1],
            rotate: [0, -90, 0],
            borderRadius: ["30%", "50%", "30%"]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[20%] -right-[10%] h-[500px] w-[500px] rounded-full bg-indigo-200/50 mix-blend-multiply blur-3xl dark:bg-indigo-900/20 dark:mix-blend-screen"
        />
        <motion.div
          animate={{
            scale: [1, 1.3, 1],
            y: [0, -100, 0]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-[20%] left-[20%] h-[700px] w-[700px] rounded-full bg-pink-200/40 mix-blend-multiply blur-3xl dark:bg-pink-900/20 dark:mix-blend-screen"
        />
      </div>

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_40%,#000_70%,transparent_100%)]" />

      <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 sm:px-6 lg:px-8">
        <div className="text-center w-full max-w-4xl mx-auto pt-10 sm:pt-20">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8 inline-flex items-center gap-2 rounded-full border border-stone-200/50 bg-white/60 px-5 py-2 text-sm font-medium text-stone-600 backdrop-blur-md dark:border-stone-800/50 dark:bg-stone-900/60 dark:text-stone-300 shadow-sm"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            Cohort LMS OS 2.0 is live <Sparkles className="h-4 w-4 text-amber-500" />
          </motion.div>

          {/* Main heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mx-auto max-w-4xl text-5xl font-extrabold tracking-tight text-neutral-900 dark:text-white sm:text-6xl lg:text-7xl"
          >
            The LMS that doesn't feel like a{" "}
            <span className="relative inline-block text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 py-2">
              chore
              <svg className="absolute -bottom-2 w-full h-3 text-pink-500" viewBox="0 0 100 10" preserveAspectRatio="none">
                <path d="M0 5 Q 50 10 100 5" stroke="currentColor" strokeWidth="4" fill="transparent" strokeLinecap="round" />
              </svg>
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mx-auto mt-8 max-w-2xl text-lg text-stone-600 dark:text-stone-400 sm:text-xl leading-relaxed"
          >
            Say goodbye to clunky enterprise software. Deliver cohort-based courses, 
            track real-time progress, and scale without losing your sanity.
          </motion.p>

          {/* CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <Link href="/contact">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-neutral-900 px-8 py-4 text-base font-semibold text-white shadow-xl transition-all hover:bg-neutral-800 hover:shadow-2xl dark:bg-white dark:text-neutral-900 dark:hover:bg-stone-100"
              >
                <span className="relative z-10">Get in touch</span>
                <ArrowRight className="relative z-10 h-4 w-4 transition-transform group-hover:translate-x-1" />
                <div className="absolute inset-0 h-full w-full translate-y-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-transform duration-300 ease-out group-hover:translate-y-0" />
                <span className="absolute inset-0 z-10 hidden h-full w-full items-center justify-center gap-2 text-white group-hover:flex">
                  Let's go <ArrowRight className="h-4 w-4" />
                </span>
              </motion.button>
            </Link>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white/50 px-8 py-4 text-base font-semibold text-neutral-900 shadow-sm backdrop-blur-sm transition-all hover:bg-white hover:shadow-md dark:border-stone-800 dark:bg-stone-900/50 dark:text-white dark:hover:bg-stone-800 dark:hover:border-stone-700"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                <Play className="h-3 w-3 fill-current ml-0.5" />
              </div>
              Watch demo
            </motion.button>
          </motion.div>

          {/* Social proof */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="mt-20 border-t border-stone-200/50 pt-10 dark:border-stone-800/50"
          >
            <p className="text-sm font-medium uppercase tracking-widest text-stone-400 dark:text-stone-500">
              TRUSTED BY INNOVATIVE TEAMS WORLDWIDE
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-8 opacity-70 grayscale transition-all hover:grayscale-0">
              {/* Fake logos using nice typography */}
              <div className="flex items-center gap-2 text-xl font-bold font-serif text-stone-800 dark:text-stone-200">
                <div className="h-6 w-6 rounded-sm bg-blue-600"></div> TechCorp
              </div>
              <div className="flex items-center gap-2 text-xl font-black italic tracking-tighter text-stone-800 dark:text-stone-200">
                <div className="h-6 w-6 rounded-full bg-rose-500"></div> EduFirst
              </div>
              <div className="flex items-center gap-1 text-xl font-medium tracking-widest text-stone-800 dark:text-stone-200">
                <svg className="h-6 w-6 text-emerald-500" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 22h20L12 2z"/></svg>
                LEARNPRO
              </div>
              <div className="flex items-center gap-2 text-2xl font-bold font-mono text-stone-800 dark:text-stone-200">
                {'<SkillUp/>'}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
