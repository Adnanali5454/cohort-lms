import Link from 'next/link';
import Footer from '@/app/components/Footer';

export const metadata = {
  title: 'Terms of Service | Cohort LMS',
  description: 'Cohort LMS Terms of Service - Legal terms governing use of our platform.',
};

export default function TermsOfServicePage() {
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
        <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">Terms of Service</h1>
        <p className="mt-2 text-stone-600 dark:text-stone-400">
          Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </p>

        <div className="mt-8 space-y-8 text-stone-700 dark:text-stone-300">
          {/* Agreement to Terms */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              1. Agreement to Terms
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                These Terms of Service ("Terms") constitute a legally binding agreement between you and LMS
                Tech ("Company," "we," "us," or "our") regarding your access to and use of the Cohort LMS
                platform, website, and services (collectively, the "Services").
              </p>
              <p>
                <strong>By accessing or using our Services, you agree to be bound by these Terms.</strong> If
                you disagree with any part of these Terms, you must not access or use our Services.
              </p>
              <p className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm dark:border-yellow-800 dark:bg-yellow-950">
                <strong>Important:</strong> These Terms contain an arbitration clause and class action waiver
                that applies to users in the United States (Section 17).
              </p>
            </div>
          </section>

          {/* Eligibility */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">2. Eligibility</h2>
            <div className="mt-4 space-y-4">
              <p>To use our Services, you must:</p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Be at least 18 years old, OR</li>
                <li>Be at least 13 years old with parental/guardian consent and supervision</li>
                <li>Have the legal capacity to enter into binding contracts</li>
                <li>Not be prohibited from using the Services under applicable laws</li>
              </ul>
              <p>
                <strong>For Educational Institutions:</strong> Organizations creating accounts on behalf of
                students must obtain necessary consents and comply with FERPA (USA), GDPR (EU), and DPDP Act
                (India).
              </p>
            </div>
          </section>

          {/* Account Registration */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              3. Account Registration and Security
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>3.1 Account Creation:</strong> You must provide accurate, complete, and current
                information during registration. You are responsible for maintaining the accuracy of your
                account information.
              </p>
              <p>
                <strong>3.2 Account Security:</strong> You are responsible for:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Maintaining the confidentiality of your password</li>
                <li>All activities that occur under your account</li>
                <li>Notifying us immediately of unauthorized access</li>
              </ul>
              <p>
                <strong>3.3 Account Types:</strong> Different account types (Super Admin, Admin, Mentor,
                Learner) have different access levels and responsibilities as defined in your organization's
                settings.
              </p>
            </div>
          </section>

          {/* Use of Services */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              4. Acceptable Use Policy
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>4.1 Permitted Use:</strong> You may use our Services for lawful educational and
                professional development purposes only.
              </p>
              <p>
                <strong>4.2 Prohibited Activities:</strong> You must NOT:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Violate any laws or regulations</li>
                <li>Infringe intellectual property rights of others</li>
                <li>Upload malware, viruses, or harmful code</li>
                <li>Attempt to gain unauthorized access to systems or accounts</li>
                <li>Harass, abuse, or harm other users</li>
                <li>Scrape, crawl, or use automated tools without permission</li>
                <li>Share account credentials with others</li>
                <li>Reverse engineer or decompile the Services</li>
                <li>Use the Services for commercial purposes without authorization</li>
                <li>Post false, misleading, or defamatory content</li>
                <li>Circumvent access restrictions or security measures</li>
              </ul>
            </div>
          </section>

          {/* Content */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">5. User Content</h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>5.1 Your Content:</strong> You retain ownership of content you create, upload, or
                submit ("User Content"). You grant us a worldwide, non-exclusive, royalty-free license to use,
                store, display, and distribute your User Content solely to provide the Services.
              </p>
              <p>
                <strong>5.2 Responsibility:</strong> You are solely responsible for your User Content and
                represent that:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>You own or have necessary rights to the content</li>
                <li>The content does not violate any laws or third-party rights</li>
                <li>The content does not contain viruses or malicious code</li>
              </ul>
              <p>
                <strong>5.3 Content Moderation:</strong> We reserve the right to review, remove, or refuse to
                display User Content that violates these Terms.
              </p>
              <p>
                <strong>5.4 Educational Records:</strong> Educational records (grades, assessments, etc.) are
                protected under FERPA (USA) and similar laws. We will not disclose these without proper
                authorization.
              </p>
            </div>
          </section>

          {/* Intellectual Property */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              6. Intellectual Property Rights
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>6.1 Our IP:</strong> The Services, including software, text, graphics, logos, and
                trademarks, are owned by Cohort LMS and protected by copyright, trademark, and other intellectual
                property laws.
              </p>
              <p>
                <strong>6.2 Limited License:</strong> We grant you a limited, non-exclusive, non-transferable
                license to access and use the Services for their intended purpose.
              </p>
              <p>
                <strong>6.3 Restrictions:</strong> You may not copy, modify, distribute, sell, or create
                derivative works from our Services without written permission.
              </p>
              <p>
                <strong>6.4 Trademarks:</strong> "Cohort LMS" and related marks are trademarks of our Company.
                You may not use them without permission.
              </p>
            </div>
          </section>

          {/* Payments */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              7. Payments and Subscriptions
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>7.1 Fees:</strong> Certain Services require payment. All fees are in USD (or local
                currency) and exclude applicable taxes unless stated otherwise.
              </p>
              <p>
                <strong>7.2 Subscriptions:</strong> Subscription plans renew automatically unless canceled.
                You authorize us to charge your payment method for recurring fees.
              </p>
              <p>
                <strong>7.3 Cancellation:</strong> You may cancel subscriptions at any time. Cancellations take
                effect at the end of the current billing period. No refunds for partial periods.
              </p>
              <p>
                <strong>7.4 Price Changes:</strong> We may change prices with 30 days' notice. Continued use
                after price changes constitutes acceptance.
              </p>
              <p>
                <strong>7.5 Refund Policy:</strong>
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>30-day money-back guarantee for new subscriptions</li>
                <li>No refunds after 30 days except as required by law</li>
                <li>Course fees may have separate refund policies</li>
              </ul>
            </div>
          </section>

          {/* Data and Privacy */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              8. Privacy and Data Protection
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                Your use of the Services is subject to our{' '}
                <Link href="/privacy" className="text-blue-600 hover:underline dark:text-blue-400">
                  Privacy Policy
                </Link>
                , which explains how we collect, use, and protect your data in compliance with GDPR, CCPA, and
                Indian data protection laws.
              </p>
            </div>
          </section>

          {/* Third-Party Services */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              9. Third-Party Services and Links
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                Our Services may integrate with third-party services (Google OAuth, payment processors, AI
                services, etc.). Your use of third-party services is subject to their terms. We are not
                responsible for third-party services or content.
              </p>
            </div>
          </section>

          {/* Termination */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              10. Termination and Suspension
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>10.1 By You:</strong> You may terminate your account at any time through account
                settings.
              </p>
              <p>
                <strong>10.2 By Us:</strong> We may suspend or terminate your access immediately without notice
                if:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>You violate these Terms</li>
                <li>Your account shows suspicious or fraudulent activity</li>
                <li>Required by law</li>
                <li>You fail to pay fees</li>
              </ul>
              <p>
                <strong>10.3 Effect of Termination:</strong> Upon termination:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Your right to use Services ceases immediately</li>
                <li>We may delete your account and data (subject to retention obligations)</li>
                <li>Provisions that by nature should survive will survive (e.g., liability, disputes)</li>
              </ul>
            </div>
          </section>

          {/* Disclaimers */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              11. Disclaimers and Warranties
            </h2>
            <div className="mt-4 space-y-4">
              <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm dark:border-red-800 dark:bg-red-950">
                <strong>IMPORTANT: PLEASE READ CAREFULLY</strong>
              </p>
              <p>
                THE SERVICES ARE PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER
                EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Warranties of merchantability or fitness for a particular purpose</li>
                <li>Warranties that the Services will be uninterrupted, error-free, or secure</li>
                <li>Warranties regarding accuracy or reliability of content</li>
              </ul>
              <p>
                WE DO NOT WARRANT THAT:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>The Services will meet your specific requirements</li>
                <li>Defects will be corrected</li>
                <li>The Services are free from viruses or harmful components</li>
              </ul>
              <p>
                <strong>Educational Disclaimer:</strong> While we strive for quality, we do not guarantee
                educational outcomes or certification acceptance by third parties.
              </p>
            </div>
          </section>

          {/* Limitation of Liability */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              12. Limitation of Liability
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, LMS TECH AND ITS AFFILIATES, OFFICERS, DIRECTORS,
                EMPLOYEES, AND AGENTS SHALL NOT BE LIABLE FOR:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>
                  INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES
                </li>
                <li>LOSS OF PROFITS, DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES</li>
                <li>DAMAGES RESULTING FROM UNAUTHORIZED ACCESS OR DATA BREACHES</li>
                <li>DAMAGES RESULTING FROM THIRD-PARTY CONDUCT OR CONTENT</li>
              </ul>
              <p>
                OUR TOTAL LIABILITY TO YOU SHALL NOT EXCEED THE GREATER OF (A) $100 OR (B) THE AMOUNT YOU PAID
                US IN THE 12 MONTHS PRECEDING THE CLAIM.
              </p>
              <p>
                <strong>Exceptions:</strong> Some jurisdictions do not allow limitation of liability for
                certain damages. In such jurisdictions, our liability is limited to the maximum extent
                permitted by law.
              </p>
            </div>
          </section>

          {/* Indemnification */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              13. Indemnification
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                You agree to indemnify, defend, and hold harmless Cohort LMS and its affiliates from any claims,
                damages, losses, liabilities, and expenses (including legal fees) arising from:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Your use of the Services</li>
                <li>Your violation of these Terms</li>
                <li>Your violation of any rights of another party</li>
                <li>Your User Content</li>
              </ul>
            </div>
          </section>

          {/* Governing Law */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              14. Governing Law and Jurisdiction
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>For Users in India:</strong> These Terms are governed by Indian law. Disputes shall be
                subject to the exclusive jurisdiction of courts in Bangalore, Karnataka, India.
              </p>
              <p>
                <strong>For Users in the EU:</strong> These Terms are governed by the laws of your country of
                residence. You may bring claims in your local courts.
              </p>
              <p>
                <strong>For Users in the USA:</strong> These Terms are governed by the laws of the State of
                California, excluding conflict of laws principles. See Section 17 for arbitration provisions.
              </p>
            </div>
          </section>

          {/* Dispute Resolution */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              15. Dispute Resolution
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>Informal Resolution:</strong> Before filing a claim, you agree to contact us at{' '}
                <a href="mailto:legal@example.com" className="text-blue-600 hover:underline dark:text-blue-400">
                  legal@example.com
                </a>{' '}
                to attempt informal resolution.
              </p>
              <p>
                <strong>For US Users - Arbitration Agreement:</strong> Any disputes shall be resolved through
                binding arbitration in accordance with the American Arbitration Association rules, except:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Small claims court actions</li>
                <li>Intellectual property disputes</li>
              </ul>
              <p>
                <strong>CLASS ACTION WAIVER:</strong> You agree to resolve disputes individually, not as part
                of a class or representative action.
              </p>
            </div>
          </section>

          {/* Changes to Terms */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              16. Changes to Terms
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                We may modify these Terms at any time. We will provide notice of material changes by:
              </p>
              <ul className="ml-6 list-disc space-y-2">
                <li>Posting updated Terms with a new "Last Updated" date</li>
                <li>Sending email notification (for significant changes)</li>
                <li>In-app notification</li>
              </ul>
              <p>
                Your continued use of Services after changes constitutes acceptance. If you disagree with
                changes, you must stop using the Services.
              </p>
            </div>
          </section>

          {/* General Provisions */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              17. General Provisions
            </h2>
            <div className="mt-4 space-y-4">
              <p>
                <strong>17.1 Entire Agreement:</strong> These Terms, together with our Privacy Policy and
                Cookie Policy, constitute the entire agreement between you and Cohort LMS.
              </p>
              <p>
                <strong>17.2 Severability:</strong> If any provision is found unenforceable, the remaining
                provisions continue in full effect.
              </p>
              <p>
                <strong>17.3 Waiver:</strong> Our failure to enforce any right or provision does not constitute
                a waiver.
              </p>
              <p>
                <strong>17.4 Assignment:</strong> You may not assign these Terms without our consent. We may
                assign them without restriction.
              </p>
              <p>
                <strong>17.5 Force Majeure:</strong> We are not liable for delays or failures due to
                circumstances beyond our reasonable control.
              </p>
            </div>
          </section>

          {/* Contact */}
          <section>
            <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">18. Contact Us</h2>
            <div className="mt-4 space-y-4">
              <p>For questions about these Terms, contact:</p>
              <div className="rounded-lg border border-stone-200 bg-stone-100 p-4 dark:border-stone-800 dark:bg-stone-900">
                <p>
                  <strong>Email:</strong>{' '}
                  <a
                    href="mailto:legal@example.com"
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    legal@example.com
                  </a>
                </p>
                <p className="mt-2">
                  <strong>Legal Department</strong>
                  <br />
                  Cohort LMS
                  <br />
                  [Your Address]
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Quick Links */}
        <div className="mt-12 rounded-lg border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">Related Policies</h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <Link href="/privacy" className="text-blue-600 hover:underline dark:text-blue-400">
              → Privacy Policy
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
