import Link from 'next/link';
import Footer from '@/app/components/Footer';

export const metadata = {
  title: 'Privacy Policy | Cohort LMS',
  description: 'Cohort LMS Privacy Policy - Compliant with GDPR, CCPA, and Indian data protection laws.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      {/* Header */}
      <header className="border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              Cohort LMS
            </Link>
            <Link
              href="/"
              className="text-sm font-medium text-stone-600 hover:text-neutral-900 dark:text-stone-400 dark:hover:text-neutral-100"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">Privacy Policy</h1>
        <p className="mt-2 text-stone-600 dark:text-stone-400">
          Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </p>

        <div className="mt-8 space-y-8 text-stone-700 dark:text-stone-300">
          {/* Introduction */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">1. Introduction</h2>
            <div className="mt-4 space-y-4">
              <p>
                Cohort LMS ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy
                explains how we collect, use, disclose, and safeguard your information when you use our
                learning management platform and related services (the "Services").
              </p>
              <p>
                We operate globally, serving users in India, the United States, and Europe. This policy
                complies with:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  <strong>Europe:</strong> General Data Protection Regulation (GDPR) - EU 2016/679
                </li>
                <li>
                  <strong>United States:</strong> California Consumer Privacy Act (CCPA), Family Educational
                  Rights and Privacy Act (FERPA), and Children's Online Privacy Protection Act (COPPA)
                </li>
                <li>
                  <strong>India:</strong> Information Technology Act, 2000, and Digital Personal Data
                  Protection Act, 2023 (DPDP Act)
                </li>
              </ul>
            </div>
          </section>

          {/* Information We Collect */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              2. Information We Collect
            </h2>
            <div className="mt-4 space-y-4">
              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                2.1 Information You Provide
              </h3>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  <strong>Account Information:</strong> Name, email address, password, phone number,
                  organization details
                </li>
                <li>
                  <strong>Profile Information:</strong> Profile picture, bio, educational background, skills,
                  certifications
                </li>
                <li>
                  <strong>Educational Data:</strong> Course enrollment, progress, grades, assignments,
                  assessments, certificates
                </li>
                <li>
                  <strong>Communication Data:</strong> Messages, forum posts, feedback, support tickets
                </li>
                <li>
                  <strong>Payment Information:</strong> Billing address, payment method (processed securely by
                  third-party processors)
                </li>
              </ul>

              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mt-6">
                2.2 Information We Collect Automatically
              </h3>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  <strong>Usage Data:</strong> Pages viewed, features used, time spent, actions taken
                </li>
                <li>
                  <strong>Device Information:</strong> IP address, browser type, device type, operating system
                </li>
                <li>
                  <strong>Log Data:</strong> Access times, pages viewed, referral URLs, crash data
                </li>
                <li>
                  <strong>Cookies and Tracking:</strong> See our{' '}
                  <Link href="/cookies" className="text-blue-600 hover:underline dark:text-blue-400">
                    Cookie Policy
                  </Link>{' '}
                  for details
                </li>
              </ul>

              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mt-6">
                2.3 Information from Third Parties
              </h3>
              <ul className="ml-6 list-disc space-y-2">
                <li>OAuth providers (Google, etc.) when you use social login</li>
                <li>Payment processors for transaction verification</li>
                <li>Educational institutions providing course content</li>
              </ul>
            </div>
          </section>

          {/* How We Use Information */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              3. How We Use Your Information
            </h2>
            <div className="mt-4 space-y-4">
              <p>We use your information for the following purposes:</p>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  <strong>Service Provision:</strong> Deliver, maintain, and improve our Services
                </li>
                <li>
                  <strong>Account Management:</strong> Create and manage your account
                </li>
                <li>
                  <strong>Communication:</strong> Send course updates, notifications, support responses
                </li>
                <li>
                  <strong>Personalization:</strong> Customize your learning experience and recommendations
                </li>
                <li>
                  <strong>Analytics:</strong> Understand usage patterns and improve Services
                </li>
                <li>
                  <strong>Security:</strong> Detect fraud, prevent abuse, ensure platform security
                </li>
                <li>
                  <strong>Legal Compliance:</strong> Comply with applicable laws and regulations
                </li>
                <li>
                  <strong>Marketing:</strong> Send promotional content (with your consent, where required)
                </li>
              </ul>

              <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950">
                <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">Legal Basis for Processing (GDPR)</h4>
                <ul className="mt-2 ml-6 list-disc space-y-1 text-sm">
                  <li>Performance of contract (to provide Services)</li>
                  <li>Legitimate interests (to improve Services and ensure security)</li>
                  <li>Legal obligation (to comply with laws)</li>
                  <li>Consent (for marketing and non-essential cookies)</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Data Sharing */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              4. How We Share Your Information
            </h2>
            <div className="mt-4 space-y-4">
              <p>We may share your information with:</p>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  <strong>Educational Institutions:</strong> Your organization/school administrators to track
                  progress
                </li>
                <li>
                  <strong>Service Providers:</strong> Cloud hosting (AWS), payment processors (Razorpay),
                  email services (Resend)
                </li>
                <li>
                  <strong>AI Services:</strong> OpenAI/Anthropic for AI assistant features (anonymized where
                  possible)
                </li>
                <li>
                  <strong>Legal Requirements:</strong> When required by law, court order, or government
                  request
                </li>
                <li>
                  <strong>Business Transfers:</strong> In case of merger, acquisition, or sale of assets
                </li>
              </ul>
              <p className="mt-4">
                <strong>We do NOT:</strong>
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Sell your personal information to third parties</li>
                <li>Share your educational records without consent (except as required by FERPA)</li>
                <li>Use your data for purposes incompatible with this policy</li>
              </ul>
            </div>
          </section>

          {/* Data Retention */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">5. Data Retention</h2>
            <div className="mt-4 space-y-4">
              <p>We retain your information for as long as necessary to:</p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Provide Services and maintain your account</li>
                <li>Comply with legal obligations (e.g., tax records: 7 years)</li>
                <li>Resolve disputes and enforce agreements</li>
              </ul>
              <p className="mt-4">Specific retention periods:</p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Account data: Active accounts + 2 years after deletion</li>
                <li>Educational records: As required by FERPA (typically 5 years)</li>
                <li>Payment records: 7 years (tax compliance)</li>
                <li>Analytics data: Anonymized after 26 months (GDPR compliance)</li>
              </ul>
            </div>
          </section>

          {/* Your Rights */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">6. Your Rights</h2>
            <div className="mt-4 space-y-4">
              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                For EU Users (GDPR Rights):
              </h3>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  <strong>Access:</strong> Request a copy of your personal data
                </li>
                <li>
                  <strong>Rectification:</strong> Correct inaccurate data
                </li>
                <li>
                  <strong>Erasure ("Right to be Forgotten"):</strong> Request deletion of your data
                </li>
                <li>
                  <strong>Restriction:</strong> Limit how we process your data
                </li>
                <li>
                  <strong>Data Portability:</strong> Receive your data in a portable format
                </li>
                <li>
                  <strong>Object:</strong> Object to processing based on legitimate interests
                </li>
                <li>
                  <strong>Withdraw Consent:</strong> At any time for consent-based processing
                </li>
                <li>
                  <strong>Lodge a Complaint:</strong> With your local data protection authority
                </li>
              </ul>

              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mt-6">
                For California Users (CCPA Rights):
              </h3>
              <ul className="ml-6 list-disc space-y-2">
                <li>Right to Know what personal information is collected</li>
                <li>Right to Delete personal information</li>
                <li>Right to Opt-Out of sale (note: we don't sell data)</li>
                <li>Right to Non-Discrimination for exercising rights</li>
              </ul>

              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mt-6">
                For Indian Users (DPDP Act Rights):
              </h3>
              <ul className="ml-6 list-disc space-y-2">
                <li>Right to access information about personal data processing</li>
                <li>Right to correction and erasure of inaccurate data</li>
                <li>Right to nominate another individual to exercise rights after death</li>
                <li>Right to lodge grievance with Data Protection Board</li>
              </ul>

              <p className="mt-4">
                To exercise your rights, contact us at:{' '}
                <a href="mailto:privacy@example.com" className="text-blue-600 hover:underline dark:text-blue-400">
                  privacy@example.com
                </a>
              </p>
            </div>
          </section>

          {/* International Transfers */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              7. International Data Transfers
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                Your information may be transferred to and processed in countries other than your own. We
                ensure adequate protection through:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  <strong>EU Standard Contractual Clauses (SCCs)</strong> for transfers from EU
                </li>
                <li>
                  <strong>Adequacy Decisions</strong> where applicable
                </li>
                <li>
                  <strong>Data Processing Agreements</strong> with all service providers
                </li>
              </ul>
              <p>
                Primary data storage locations: AWS (US-East, EU-West, AP-South regions based on your
                location)
              </p>
            </div>
          </section>

          {/* Security */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">8. Data Security</h2>
            <div className="mt-4 space-y-4">
              <p>We implement industry-standard security measures:</p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Encryption in transit (TLS 1.3) and at rest (AES-256)</li>
                <li>Regular security audits and penetration testing</li>
                <li>Access controls and authentication (MFA available)</li>
                <li>Secure development practices</li>
                <li>Employee training on data protection</li>
                <li>Incident response procedures</li>
              </ul>
              <p className="mt-4">
                Despite our efforts, no method of transmission or storage is 100% secure. If you suspect a
                security breach, contact us immediately at{' '}
                <a
                  href="mailto:security@example.com"
                  className="text-blue-600 hover:underline dark:text-blue-400"
                >
                  security@example.com
                </a>
                .
              </p>
            </div>
          </section>

          {/* Children's Privacy */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              9. Children's Privacy
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>COPPA Compliance (USA):</strong> We do not knowingly collect information from children
                under 13 without verifiable parental consent. Educational institutions using our Services for
                students under 13 must obtain necessary consents.
              </p>
              <p>
                <strong>GDPR (EU):</strong> Users under 16 (or lower age set by member state) require parental
                consent for information society services.
              </p>
              <p>
                <strong>India:</strong> Children under 18 require parental/guardian consent as per DPDP Act.
              </p>
              <p>
                If you believe we have collected data from a child without proper consent, contact us at{' '}
                <a href="mailto:privacy@example.com" className="text-blue-600 hover:underline dark:text-blue-400">
                  privacy@example.com
                </a>
                .
              </p>
            </div>
          </section>

          {/* Cookies */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">10. Cookies</h2>
            <div className="mt-4 space-y-4">
              <p>
                We use cookies and similar tracking technologies. See our{' '}
                <Link href="/cookies" className="text-blue-600 hover:underline dark:text-blue-400">
                  Cookie Policy
                </Link>{' '}
                for detailed information about:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Types of cookies we use</li>
                <li>Purpose of each cookie</li>
                <li>How to manage cookie preferences</li>
                <li>Third-party cookies</li>
              </ul>
            </div>
          </section>

          {/* Changes to Policy */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              11. Changes to This Policy
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                We may update this Privacy Policy periodically. We will notify you of material changes by:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Posting the updated policy on this page</li>
                <li>Updating the "Last Updated" date</li>
                <li>Sending email notification (for significant changes)</li>
                <li>In-app notification</li>
              </ul>
              <p>Your continued use of Services after changes indicates acceptance of the updated policy.</p>
            </div>
          </section>

          {/* Contact */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">12. Contact Us</h2>
            <div className="mt-4 space-y-4">
              <p>For privacy-related inquiries, contact:</p>
              <div className="rounded-lg border border-stone-200 bg-stone-100 p-4 dark:border-stone-800 dark:bg-stone-900">
                <p>
                  <strong>Email:</strong>{' '}
                  <a
                    href="mailto:privacy@example.com"
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    privacy@example.com
                  </a>
                </p>
                <p className="mt-2">
                  <strong>Data Protection Officer (DPO):</strong>{' '}
                  <a href="mailto:dpo@example.com" className="text-blue-600 hover:underline dark:text-blue-400">
                    dpo@example.com
                  </a>
                </p>
                <p className="mt-2">
                  <strong>Mailing Address:</strong>
                  <br />
                  Cohort LMS Privacy Team
                  <br />
                  [Your Address]
                </p>
              </div>

              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mt-6">
                Supervisory Authorities:
              </h3>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  <strong>EU:</strong> Contact your local data protection authority (
                  <a
                    href="https://edpb.europa.eu/about-edpb/board/members_en"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    list here
                  </a>
                  )
                </li>
                <li>
                  <strong>India:</strong> Data Protection Board (once operational under DPDP Act)
                </li>
                <li>
                  <strong>USA:</strong> Federal Trade Commission (FTC)
                </li>
              </ul>
            </div>
          </section>

          {/* Specific Disclosures */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              13. Region-Specific Disclosures
            </h2>
            <div className="mt-4 space-y-4">
              <h3 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                California Residents (CCPA)
              </h3>
              <p className="font-medium">Categories of Personal Information Collected (Last 12 Months):</p>
              <ul className="ml-6 list-disc space-y-1 text-sm">
                <li>Identifiers (name, email, IP address)</li>
                <li>
                  Commercial information (transaction history, course purchases)
                </li>
                <li>Internet activity (usage data, browsing history)</li>
                <li>Geolocation data</li>
                <li>Audio/visual information (profile photos, recorded sessions)</li>
                <li>Education information (courses, grades, certificates)</li>
              </ul>
              <p className="mt-2">
                <strong>Do Not Sell:</strong> We do not sell personal information.
              </p>
            </div>
          </section>
        </div>

        {/* Quick Links */}
        <div className="mt-12 rounded-lg border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Related Policies</h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <Link href="/terms" className="text-blue-600 hover:underline dark:text-blue-400">
              → Terms of Service
            </Link>
            <Link href="/cookies" className="text-blue-600 hover:underline dark:text-blue-400">
              → Cookie Policy
            </Link>
            <Link href="/gdpr" className="text-blue-600 hover:underline dark:text-blue-400">
              → GDPR Compliance
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
