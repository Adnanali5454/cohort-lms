import Link from 'next/link';
import Footer from '@/app/components/Footer';

export const metadata = {
  title: 'Cookie Policy | Cohort LMS',
  description: 'Learn how Cohort LMS uses cookies and similar tracking technologies.',
};

export default function CookiePolicyPage() {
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
        <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">Cookie Policy</h1>
        <p className="mt-2 text-stone-600 dark:text-stone-400">
          Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </p>

        <div className="mt-8 space-y-8 text-stone-700 dark:text-stone-300">
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">What Are Cookies?</h2>
            <p className="mt-4">
              Cookies are small text files stored on your device when you visit websites. They help websites
              remember your preferences, maintain your session, and provide analytics.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Cookies We Use</h2>
            <div className="mt-4 space-y-6">
              <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Essential Cookies (Required)</h3>
                <p className="mt-2 text-sm">These cookies are necessary for the website to function. They cannot be disabled.</p>
                <ul className="mt-2 ml-6 list-disc space-y-1 text-sm">
                  <li><strong>next-auth.session-token:</strong> Maintains your login session</li>
                  <li><strong>csrf-token:</strong> Security token to prevent cross-site attacks</li>
                  <li><strong>language-preference:</strong> Remembers your language selection</li>
                </ul>
              </div>

              <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Functional Cookies</h3>
                <p className="mt-2 text-sm">These cookies enhance functionality and personalization.</p>
                <ul className="mt-2 ml-6 list-disc space-y-1 text-sm">
                  <li><strong>theme-preference:</strong> Saves dark/light mode preference</li>
                  <li><strong>dashboard-layout:</strong> Remembers your dashboard customizations</li>
                </ul>
              </div>

              <div className="rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Analytics Cookies</h3>
                <p className="mt-2 text-sm">These cookies help us understand how visitors use our website.</p>
                <ul className="mt-2 ml-6 list-disc space-y-1 text-sm">
                  <li><strong>_ga, _gid:</strong> Google Analytics (anonymized)</li>
                  <li><strong>usage-stats:</strong> Internal analytics</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Managing Cookies</h2>
            <p className="mt-4">You can control cookies through:</p>
            <ul className="mt-4 ml-6 list-disc space-y-2">
              <li><strong>Browser Settings:</strong> Most browsers allow you to block or delete cookies</li>
              <li><strong>Our Cookie Banner:</strong> Manage preferences when you first visit</li>
              <li><strong>Account Settings:</strong> Adjust preferences in your account dashboard</li>
            </ul>
            <p className="mt-4 text-sm text-stone-600 dark:text-stone-400">
              Note: Blocking essential cookies may prevent you from using certain features of our Services.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Third-Party Cookies</h2>
            <p className="mt-4">We use services that may set their own cookies:</p>
            <ul className="mt-4 ml-6 list-disc space-y-2">
              <li><strong>Google Analytics:</strong> Website analytics</li>
              <li><strong>Payment Processors:</strong> Secure payment processing</li>
              <li><strong>OAuth Providers:</strong> Social login functionality</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Your Rights</h2>
            <p className="mt-4">Under GDPR and other privacy laws, you have the right to:</p>
            <ul className="mt-4 ml-6 list-disc space-y-2">
              <li>Know what cookies are being used</li>
              <li>Accept or reject non-essential cookies</li>
              <li>Withdraw consent at any time</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Contact Us</h2>
            <p className="mt-4">
              For questions about our use of cookies, contact:{' '}
              <a href="mailto:privacy@example.com" className="text-blue-600 hover:underline dark:text-blue-400">
                privacy@example.com
              </a>
            </p>
          </section>
        </div>

        <div className="mt-12 rounded-lg border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Related Policies</h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <Link href="/privacy" className="text-blue-600 hover:underline dark:text-blue-400">
              → Privacy Policy
            </Link>
            <Link href="/terms" className="text-blue-600 hover:underline dark:text-blue-400">
              → Terms of Service
            </Link>
            <Link href="/gdpr" className="text-blue-600 hover:underline dark:text-blue-400">
              → GDPR Compliance
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
