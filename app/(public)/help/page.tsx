import Link from 'next/link';
import { BookOpen, MessageCircle, FileQuestion, Settings, Users, Video } from 'lucide-react';
import Footer from '@/app/components/Footer';

export const metadata = {
  title: 'Help Center | Cohort LMS',
  description: 'Get help and find answers to common questions about using Cohort LMS.',
};

export default function HelpPage() {
  const categories = [
    {
      icon: BookOpen,
      title: 'Getting Started',
      description: 'Learn the basics of Cohort LMS',
      articles: ['Creating your first course', 'Inviting users', 'Setting up your organization'],
    },
    {
      icon: Users,
      title: 'User Management',
      description: 'Manage admins, mentors, and learners',
      articles: ['Adding users', 'Roles and permissions', 'User profiles'],
    },
    {
      icon: Video,
      title: 'Courses & Content',
      description: 'Create and manage courses',
      articles: ['Course creation', 'Adding modules', 'Uploading content', 'Live sessions'],
    },
    {
      icon: FileQuestion,
      title: 'Assessments',
      description: 'Assignments, quizzes, and grading',
      articles: ['Creating assignments', 'Building assessments', 'Grading submissions'],
    },
    {
      icon: Settings,
      title: 'Settings & Configuration',
      description: 'Customize your LMS',
      articles: ['Organization settings', 'Payment setup', 'Integrations'],
    },
    {
      icon: MessageCircle,
      title: 'Troubleshooting',
      description: 'Common issues and solutions',
      articles: ['Login problems', 'Upload errors', 'Performance issues'],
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
            <Link href="/" className="text-sm font-medium text-stone-600 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100">
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">How can we help you?</h1>
          <div className="mx-auto mt-6 max-w-2xl">
            <input
              type="search"
              placeholder="Search for help articles..."
              className="w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-neutral-900 placeholder-stone-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-stone-700 dark:bg-stone-900 dark:text-neutral-100 dark:placeholder-stone-400"
            />
          </div>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => (
            <div
              key={index}
              className="rounded-2xl border border-stone-200 bg-white p-6 transition-shadow hover:shadow-lg dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="mb-4 inline-flex rounded-lg bg-blue-100 p-3 dark:bg-blue-900">
                <category.icon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">{category.title}</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{category.description}</p>
              <ul className="mt-4 space-y-2">
                {category.articles.map((article, idx) => (
                  <li key={idx}>
                    <Link
                      href="#"
                      className="text-sm text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {article}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-stone-200 bg-white py-16 dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Still need help?</h2>
            <p className="mt-2 text-stone-600 dark:text-stone-400">
              Can't find what you're looking for? Our support team is here to help.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Link
                href="/contact"
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
              >
                Contact Support
              </Link>
              <Link
                href="/api-docs"
                className="rounded-lg border border-stone-300 bg-transparent px-6 py-3 font-medium text-neutral-900 hover:bg-stone-100 dark:border-stone-700 dark:text-neutral-100 dark:hover:bg-stone-800"
              >
                API Documentation
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
