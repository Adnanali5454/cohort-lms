"use client";

import { Check, Info } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

const plans = [
  {
    name: "Starter",
    price: "₹4,999",
    period: "/mo",
    description: "Perfect for small teams",
    features: [
      "Up to 3 mentor seats",
      "Unlimited learners",
      "5 active courses",
      "Basic analytics",
      "Email support",
      "Standard branding",
    ],
    cta: "Start Free Trial",
    highlighted: false,
    delay: 0.1,
  },
  {
    name: "Professional",
    price: "₹9,999",
    period: "/mo",
    description: "For growing organizations",
    features: [
      "Up to 10 mentor seats",
      "Unlimited learners",
      "Unlimited courses",
      "Advanced live analytics",
      "Priority 24/7 support",
      "Custom branding & domains",
      "AI Assistant access",
      "Certificate generation",
    ],
    cta: "Start Free Trial",
    highlighted: true,
    delay: 0.2,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "Scale without limits",
    features: [
      "Unlimited mentor seats",
      "Unlimited learners",
      "Unlimited courses",
      "Custom reporting APIs",
      "Dedicated success manager",
      "Full white-label solution",
      "SSO & Directory Sync",
      "SLA guarantee (99.9%)",
    ],
    cta: "Contact Sales",
    highlighted: false,
    delay: 0.3,
  },
];

export function PricingSection() {
  return (
    <section className="bg-white py-24 dark:bg-black relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-1.5 text-sm font-medium text-orange-600 dark:border-orange-900/50 dark:bg-orange-900/20 dark:text-orange-400 mb-8"
          >
            <Info className="h-4 w-4" /> Radical Transparency
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-4xl font-black tracking-tight text-neutral-900 dark:text-white sm:text-5xl"
          >
            Zero hidden fees. <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400">
              Only pay for mentors.
            </span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-6 text-xl text-stone-600 dark:text-stone-400"
          >
            We don't punish you for growing. Add as many students as you want—forever. 
            No per-user taxes here.
          </motion.p>
        </div>

        {/* Pricing cards */}
        <div className="mt-20 grid gap-8 lg:grid-cols-3 items-center">
          {plans.map((plan) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: plan.delay, duration: 0.5, type: "spring" }}
              className={`relative rounded-[2rem] p-8 sm:p-10 transition-all duration-300 hover:-translate-y-2 ${
                plan.highlighted
                  ? "bg-neutral-900 text-white shadow-2xl shadow-indigo-500/10 dark:bg-stone-900 border border-stone-800"
                  : "bg-stone-50 text-neutral-900 border border-stone-200 dark:bg-stone-900/50 dark:border-stone-800 dark:text-white"
              }`}
            >
              {plan.highlighted && (
                <>
                  {/* Animated gradient border for popular plan via pseudo element approach */}
                  <div className="absolute -inset-[2px] rounded-[2.1rem] bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-50 blur-sm -z-10 animate-pulse" />
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2">
                    <span className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 px-5 py-2 text-sm font-bold text-white shadow-lg">
                      ✨ Most Popular
                    </span>
                  </div>
                </>
              )}

              <div className="mb-8">
                <h3 className={`text-2xl font-bold ${plan.highlighted ? "text-white" : "text-neutral-900 dark:text-white"}`}>
                  {plan.name}
                </h3>
                <p className={`mt-2 text-sm ${plan.highlighted ? "text-stone-400" : "text-stone-500 dark:text-stone-400"}`}>
                  {plan.description}
                </p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className={`text-5xl font-black tracking-tighter ${plan.highlighted ? "text-white" : "text-neutral-900 dark:text-white"}`}>
                    {plan.price}
                  </span>
                  {plan.period && (
                    <span className={`text-xl font-medium ${plan.highlighted ? "text-stone-400" : "text-stone-500 dark:text-stone-400"}`}>
                      {plan.period}
                    </span>
                  )}
                </div>
              </div>

              <ul className="mb-10 space-y-4">
                {plan.features.map((feature, i) => {
                  const isUnlimited = feature.toLowerCase().includes("unlimited learners");
                  return (
                    <li key={i} className="flex items-start gap-3">
                      <div className={`mt-1 flex-shrink-0 rounded-full p-1 ${
                        plan.highlighted ? "bg-indigo-500/20 text-indigo-300" : "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                      }`}>
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </div>
                      <span className={`text-base font-medium ${
                        isUnlimited 
                          ? (plan.highlighted ? "text-amber-300" : "text-amber-600 dark:text-amber-400") 
                          : (plan.highlighted ? "text-stone-300" : "text-stone-600 dark:text-stone-300")
                      }`}>
                        {feature}
                      </span>
                    </li>
                  )
                })}
              </ul>

              <Link
                href="/contact"
                className={`flex w-full items-center justify-center rounded-2xl py-4 text-base font-bold transition-all ${
                  plan.highlighted
                    ? "bg-white text-neutral-900 hover:bg-stone-200 hover:scale-[1.02] active:scale-[0.98]"
                    : "bg-neutral-900 text-white hover:bg-neutral-800 hover:scale-[1.02] active:scale-[0.98] dark:bg-white dark:text-neutral-900 dark:hover:bg-stone-200"
                }`}
              >
                {plan.cta}
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Additional info */}
        <motion.div 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6 }}
          className="mt-16 text-center"
        >
          <p className="text-lg font-medium text-stone-500 dark:text-stone-400">
            Have 50+ mentors? <Link href="/contact" className="text-indigo-600 dark:text-indigo-400 hover:underline decoration-2 underline-offset-4">Let's build a custom plan.</Link>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
