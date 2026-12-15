import Link from 'next/link';
import { BookOpen, Video, ClipboardList, Award, Users, BarChart, MessageCircle, Zap } from 'lucide-react';
import Footer from '@/app/components/Footer';

export const metadata = {
  title: 'Features | Cohort LMS',
  description: 'Discover powerful features that make Cohort LMS the perfect learning management solution.',
};

export default function FeaturesPage() {
  const features = [
    {
      icon: BookOpen,
      title: 'Course Management',
      description: 'Create, organize, and deliver engaging courses with modules, content, and learning paths.',
    },
    {
      icon: Video,
      title: 'Live Sessions',
      description: 'Conduct interactive live classes with integrated video conferencing and screen sharing.',
    },
    {
      icon: ClipboardList,
      title: 'Assignments & Assessments',
      description: 'Create assignments, quizzes, and assessments with automated grading and feedback.',
    },
    {
      icon: Award,
      title: 'Certificates & Badges',
      description: 'Award certificates and achievement badges to recognize learner accomplishments.',
    },
    {
      icon: Users,
      title: 'Multi-Role Support',
      description: 'Manage admins, mentors, and learners with role-based access control.',
    },
    {
      icon: BarChart,
      title: 'Analytics & Reports',
      description: 'Track progress, attendance, and performance with comprehensive analytics dashboards.',
    },
    {
      icon: MessageCircle,
      title: 'AI-Powered Assistant',
      description: 'Get instant help with an intelligent AI tutor that answers questions and provides guidance.',
    },
    {
      icon: Zap,
      title: 'Integrations',
      description: 'Connect with popular tools like Google, payment gateways, and communication platforms.',
    },
  ];

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      <header className="border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              Cohort LMS
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-sm font-medium text-stone-600 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100">
                Sign In
              </Link>
              <Link href="/contact" className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-5xl">
            Everything You Need to<br />
            <span className="text-blue-600 dark:text-blue-400">Manage Learning</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-stone-600 dark:text-stone-400">
            Powerful features designed to make online education seamless, engaging, and effective for
            institutions, educators, and learners.
          </p>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={index}
              className="rounded-2xl border border-stone-200 bg-white p-6 transition-shadow hover:shadow-lg dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="mb-4 inline-flex rounded-lg bg-blue-100 p-3 dark:bg-blue-900">
                <feature.icon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">{feature.title}</h3>
              <p className="mt-2 text-stone-600 dark:text-stone-400">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-neutral-900 py-16 dark:bg-neutral-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-white">Ready to Get Started?</h2>
            <p className="mt-4 text-stone-300">Join thousands using Cohort LMS worldwide</p>
            <div className="mt-8 flex justify-center gap-4">
              <Link href="/contact" className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700">
                Start Free Trial
              </Link>
              <Link href="/contact" className="rounded-lg border border-stone-600 bg-transparent px-6 py-3 font-medium text-white hover:bg-stone-800">
                Contact Sales
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
