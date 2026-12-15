"use client";

import {
  Building2,
  Palette,
  BarChart3,
  Bot,
  Users,
  Video,
} from "lucide-react";
import { motion } from "framer-motion";

const features = [
  {
    icon: Building2,
    title: "Multi-Tenant Architecture",
    description: "Each org gets isolated data and custom subdomains.",
    colSpan: "md:col-span-2",
    color: "from-blue-500/20 to-cyan-500/20",
    iconColor: "text-blue-500",
  },
  {
    icon: Palette,
    title: "White-Label Branding",
    description: "Customize logos, colors, and domains seamlessly.",
    colSpan: "md:col-span-1",
    color: "from-pink-500/20 to-rose-500/20",
    iconColor: "text-pink-500",
  },
  {
    icon: Bot,
    title: "AI-Powered Assistant",
    description: "Built-in 24/7 chatbot for instant course help.",
    colSpan: "md:col-span-1",
    rowSpan: "md:row-span-2",
    color: "from-purple-500/20 to-indigo-500/20",
    iconColor: "text-purple-500",
  },
  {
    icon: BarChart3,
    title: "Real-Time Analytics",
    description: "Beautiful dashboards mapping out attendance & progress.",
    colSpan: "md:col-span-2",
    color: "from-emerald-500/20 to-teal-500/20",
    iconColor: "text-emerald-500",
  },
  {
    icon: Users,
    title: "Cohort-Based Groups",
    description: "Batched learning with mentors and live feedback.",
    colSpan: "md:col-span-1",
    color: "from-amber-500/20 to-orange-500/20",
    iconColor: "text-amber-500",
  },
  {
    icon: Video,
    title: "Live Session Management",
    description: "Google Meet & Zoom integration out of the box.",
    colSpan: "md:col-span-2",
    color: "from-red-500/20 to-rose-500/20",
    iconColor: "text-red-500",
  },
];

export function FeatureGrid() {
  return (
    <section className="relative overflow-hidden bg-[#fafafa] py-24 dark:bg-[#0a0a0a]">
      {/* Background radial gradient */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-indigo-50/50 blur-3xl dark:bg-indigo-900/10 pointer-events-none" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center max-w-3xl mx-auto">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white sm:text-5xl"
          >
            Everything you need. 
            <span className="block text-indigo-500 mt-2">Nothing you don't.</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-6 text-lg leading-relaxed text-stone-600 dark:text-stone-400"
          >
            A powerful suite of tools masked behind an elegant, ridiculously easy-to-use interface.
          </motion.p>
        </div>

        {/* Bento Grid */}
        <div className="mt-20 grid gap-4 sm:grid-cols-2 md:grid-cols-3 md:grid-rows-3 lg:gap-6 auto-rows-fr">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, type: "spring", stiffness: 100 }}
                className={`group relative overflow-hidden rounded-3xl border border-stone-200/60 bg-white/40 p-8 backdrop-blur-2xl transition-all hover:border-stone-300 hover:shadow-2xl dark:border-stone-800/60 dark:bg-stone-900/40 dark:hover:border-stone-700 flex flex-col justify-between ${feature.colSpan} ${feature.rowSpan || ""}`}
              >
                {/* Glow effect on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 transition-opacity duration-500 group-hover:opacity-100 dark:opacity-0`} />
                
                <div className="relative z-10">
                  <div className={`mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-stone-800 ring-1 ring-stone-900/5 dark:ring-white/10 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className={`h-6 w-6 ${feature.iconColor}`} />
                  </div>
                  <h3 className="mb-3 text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="text-stone-600 dark:text-stone-400 text-lg">
                    {feature.description}
                  </p>
                </div>

                {/* Decorative element */}
                <div className="absolute right-0 bottom-0 translate-x-1/3 translate-y-1/3 h-32 w-32 rounded-full bg-gradient-to-tl from-stone-200/50 to-transparent blur-2xl dark:from-stone-800/50" />
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
