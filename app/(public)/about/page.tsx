import Link from 'next/link';
import { ArrowRight, Users, Target, Heart, Award } from 'lucide-react';
import Footer from '@/app/components/Footer';

export const metadata = {
  title: 'About Us | Cohort LMS',
  description: 'Learn about Cohort LMS - empowering education through innovative learning management solutions across India, USA, and Europe.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      {/* Header */}
      <header className="border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              Cohort LMS
            </Link>
            <div className="flex items-center gap-4">
              <Link
                href="/login"
                className="text-sm font-medium text-stone-600 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100"
              >
                Sign In
              </Link>
              <Link
                href="/contact"
                className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-5xl lg:text-6xl">
            Empowering Education,
            <br />
            <span className="text-blue-600 dark:text-blue-400">Transforming Lives</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-stone-600 dark:text-stone-400">
            Cohort LMS is a comprehensive learning management platform designed to bridge the gap between
            educators and learners, making quality education accessible across India, USA, and Europe.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-white py-16 dark:bg-stone-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-8 dark:border-stone-800 dark:bg-stone-950">
              <div className="mb-4 inline-flex rounded-lg bg-blue-100 p-3 dark:bg-blue-900">
                <Target className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Our Mission</h2>
              <p className="mt-4 text-stone-600 dark:text-stone-400">
                To democratize education by providing a powerful, intuitive learning management system that
                empowers institutions, educators, and learners worldwide. We believe quality education should
                be accessible to everyone, everywhere.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-8 dark:border-stone-800 dark:bg-stone-950">
              <div className="mb-4 inline-flex rounded-lg bg-purple-100 p-3 dark:bg-purple-900">
                <Heart className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Our Vision</h2>
              <p className="mt-4 text-stone-600 dark:text-stone-400">
                To become the world's most trusted learning management platform, fostering a global community
                of learners and educators who collaborate, innovate, and grow together across borders and
                cultures.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">Our Story</h2>
          <div className="mt-6 space-y-4 text-stone-600 dark:text-stone-400">
            <p>
              Founded in 2024, Cohort LMS emerged from a simple observation: traditional learning management
              systems were either too complex, too expensive, or lacked the features needed for modern
              education. We set out to change that.
            </p>
            <p>
              Our founders, with combined decades of experience in education technology and software
              development, envisioned a platform that would be powerful yet intuitive, feature-rich yet
              affordable, and globally accessible while respecting local needs and regulations.
            </p>
            <p>
              Today, Cohort LMS serves thousands of institutions and hundreds of thousands of learners across
              three continents. We're proud to operate in India, the United States, and Europe, each market
              bringing unique perspectives that make our platform better for everyone.
            </p>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-white py-16 dark:bg-stone-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">Our Core Values</h2>
            <p className="mt-4 text-stone-600 dark:text-stone-400">
              These principles guide everything we do
            </p>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="text-center">
              <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Student-Centric</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                Every feature we build puts learners first
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900">
                <Award className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Excellence</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                We strive for the highest quality in everything
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900">
                <Heart className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Integrity</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                Transparent, ethical, and honest in all dealings
              </p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900">
                <Target className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Innovation</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                Continuously evolving to meet tomorrow's needs
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Global Presence */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">Global Presence</h2>
          <p className="mt-4 text-stone-600 dark:text-stone-400">
            Serving learners and institutions worldwide
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center dark:border-stone-800 dark:bg-stone-900">
            <div className="text-4xl font-bold text-blue-600 dark:text-blue-400">🇮🇳</div>
            <h3 className="mt-4 text-xl font-semibold text-neutral-900 dark:text-neutral-100">India</h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              Supporting India's digital education revolution with localized features and compliance with IT
              Act 2000 and DPDP Act 2023.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center dark:border-stone-800 dark:bg-stone-900">
            <div className="text-4xl font-bold text-blue-600 dark:text-blue-400">🇺🇸</div>
            <h3 className="mt-4 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
              United States
            </h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              Empowering American institutions with FERPA-compliant solutions and cutting-edge learning
              technologies.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center dark:border-stone-800 dark:bg-stone-900">
            <div className="text-4xl font-bold text-blue-600 dark:text-blue-400">🇪🇺</div>
            <h3 className="mt-4 text-xl font-semibold text-neutral-900 dark:text-neutral-100">Europe</h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              Serving European learners with full GDPR compliance and multilingual support for diverse
              communities.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-neutral-900 py-16 dark:bg-neutral-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-white">Ready to Transform Your Learning Experience?</h2>
            <p className="mt-4 text-stone-300">
              Join thousands of institutions and learners already using Cohort LMS
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
              >
                Get Started Free
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-lg border border-stone-600 bg-transparent px-6 py-3 font-medium text-white hover:bg-stone-800"
              >
                Contact Sales
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
