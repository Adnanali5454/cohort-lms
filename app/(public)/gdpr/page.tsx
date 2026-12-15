import Link from 'next/link';
import { Shield, Eye, Lock, UserX, Download, FileText } from 'lucide-react';
import Footer from '@/app/components/Footer';

export const metadata = {
  title: 'GDPR Compliance | Cohort LMS',
  description: 'Learn about Cohort LMS GDPR compliance and how we protect EU user data.',
};

export default function GDPRPage() {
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

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">GDPR Compliance</h1>
        <p className="mt-2 text-lg text-stone-600 dark:text-stone-400">
          Your data protection rights under the General Data Protection Regulation
        </p>

        {/* Overview */}
        <div className="mt-8 rounded-lg border border-blue-200 bg-blue-50 p-6 dark:border-blue-800 dark:bg-blue-950">
          <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">Our Commitment</h2>
          <p className="mt-2 text-stone-700 dark:text-stone-300">
            Cohort LMS is fully committed to GDPR compliance. We implement technical and organizational measures
            to ensure the protection of your personal data and respect your rights as a data subject.
          </p>
        </div>

        {/* Your Rights */}
        <div className="mt-8 space-y-6">
          <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Your GDPR Rights</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex gap-4 rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex-shrink-0">
                <Eye className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Right to Access</h3>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Request a copy of all personal data we hold about you
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex-shrink-0">
                <FileText className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Right to Rectification</h3>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Correct any inaccurate or incomplete data
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex-shrink-0">
                <UserX className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Right to Erasure</h3>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Request deletion of your personal data ("Right to be Forgotten")
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex-shrink-0">
                <Lock className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Right to Restriction</h3>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Limit how we process your personal data
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex-shrink-0">
                <Download className="h-8 w-8 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Right to Data Portability</h3>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Receive your data in a portable, machine-readable format
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <div className="flex-shrink-0">
                <Shield className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Right to Object</h3>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Object to processing based on legitimate interests
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* How to Exercise Rights */}
        <div className="mt-8 space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">How to Exercise Your Rights</h2>
          <p className="text-stone-700 dark:text-stone-300">
            To exercise any of your GDPR rights, please:
          </p>
          <ol className="ml-6 list-decimal space-y-2 text-stone-700 dark:text-stone-300">
            <li>Email us at <a href="mailto:gdpr@example.com" className="text-blue-600 hover:underline dark:text-blue-400">gdpr@example.com</a> or <a href="mailto:dpo@example.com" className="text-blue-600 hover:underline dark:text-blue-400">dpo@example.com</a></li>
            <li>Specify which right you wish to exercise</li>
            <li>Provide proof of identity (to prevent unauthorized disclosure)</li>
            <li>We will respond within 30 days</li>
          </ol>
        </div>

        {/* Our GDPR Compliance Measures */}
        <div className="mt-8 space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Our Compliance Measures</h2>
          <div className="space-y-4">
            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Data Processing Agreements</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                We have Data Processing Agreements (DPAs) with all third-party processors in accordance with Article 28 GDPR.
              </p>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Standard Contractual Clauses</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                We use EU Standard Contractual Clauses (SCCs) for international data transfers outside the EU.
              </p>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Data Protection Impact Assessments</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                We conduct DPIAs for high-risk processing activities as required by Article 35 GDPR.
              </p>
            </div>

            <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Privacy by Design & Default</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                Data protection principles are integrated into all our systems and processes from the ground up.
              </p>
            </div>
          </div>
        </div>

        {/* Data Protection Officer */}
        <div className="mt-8 rounded-lg border border-green-200 bg-green-50 p-6 dark:border-green-800 dark:bg-green-950">
          <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">Data Protection Officer</h2>
          <p className="mt-2 text-stone-700 dark:text-stone-300">
            Our Data Protection Officer (DPO) oversees GDPR compliance and is available to answer your questions:
          </p>
          <p className="mt-4">
            <strong>Email:</strong> <a href="mailto:dpo@example.com" className="text-blue-600 hover:underline dark:text-blue-400">dpo@example.com</a>
          </p>
        </div>

        {/* Supervisory Authority */}
        <div className="mt-8 space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Lodge a Complaint</h2>
          <p className="text-stone-700 dark:text-stone-300">
            If you believe we have not adequately addressed your concerns, you have the right to lodge a complaint
            with your local data protection supervisory authority:
          </p>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Find your local authority: <a href="https://edpb.europa.eu/about-edpb/board/members_en" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-400">European Data Protection Board</a>
          </p>
        </div>

        {/* Related Links */}
        <div className="mt-12 rounded-lg border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Related Policies</h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <Link href="/privacy" className="text-blue-600 hover:underline dark:text-blue-400">
              → Privacy Policy
            </Link>
            <Link href="/terms" className="text-blue-600 hover:underline dark:text-blue-400">
              → Terms of Service
            </Link>
            <Link href="/cookies" className="text-blue-600 hover:underline dark:text-blue-400">
              → Cookie Policy
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
