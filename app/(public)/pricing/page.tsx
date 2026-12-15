import Link from 'next/link';
import { Check } from 'lucide-react';
import Footer from '@/app/components/Footer';

export const metadata = {
  title: 'Pricing | Cohort LMS',
  description: 'Simple, transparent pricing for teams of all sizes.',
};

export default function PricingPage() {
  const plans = [
    {
      name: 'Starter',
      price: '$49',
      period: '/month',
      description: 'Perfect for small teams getting started',
      features: [
        'Up to 100 learners',
        'Unlimited courses',
        'Basic analytics',
        '10 GB storage',
        'Email support',
      ],
    },
    {
      name: 'Professional',
      price: '$149',
      period: '/month',
      description: 'For growing organizations',
      features: [
        'Up to 500 learners',
        'Unlimited courses',
        'Advanced analytics',
        '100 GB storage',
        'Priority support',
        'Custom branding',
        'API access',
      ],
      popular: true,
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      period: '',
      description: 'For large organizations with specific needs',
      features: [
        'Unlimited learners',
        'Unlimited courses',
        'Custom analytics',
        'Unlimited storage',
        '24/7 dedicated support',
        'Custom integrations',
        'SSO & SAML',
        'SLA guarantee',
      ],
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
          <h1 className="text-4xl font-bold text-neutral-900 dark:text-neutral-100 sm:text-5xl">
            Simple, Transparent Pricing
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-stone-600 dark:text-stone-400">
            Choose the plan that fits your needs. All plans include a 30-day money-back guarantee.
          </p>
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative rounded-2xl border p-8 ${
                plan.popular
                  ? 'border-blue-600 bg-white shadow-lg dark:border-blue-400 dark:bg-stone-900'
                  : 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-4 py-1 text-sm font-medium text-white">
                  Most Popular
                </div>
              )}
              <h3 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">{plan.name}</h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{plan.description}</p>
              <div className="mt-6 flex items-baseline">
                <span className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">{plan.price}</span>
                <span className="ml-1 text-stone-600 dark:text-stone-400">{plan.period}</span>
              </div>
              <ul className="mt-6 space-y-3">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <Check className="h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                    <span className="text-stone-700 dark:text-stone-300">{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/contact"
                className={`mt-8 block rounded-lg px-6 py-3 text-center font-medium ${
                  plan.popular
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-stone-100 text-neutral-900 hover:bg-stone-200 dark:bg-stone-800 dark:text-neutral-100 dark:hover:bg-stone-700'
                }`}
              >
                {plan.name === 'Enterprise' ? 'Contact Sales' : 'Start Free Trial'}
              </Link>
            </div>
          ))}
        </div>

        <p className="mt-12 text-center text-sm text-stone-600 dark:text-stone-400">
          All plans include SSL, daily backups, and GDPR compliance. Need a custom plan?{' '}
          <Link href="/contact" className="text-blue-600 hover:underline dark:text-blue-400">
            Contact us
          </Link>
        </p>
      </section>

      <Footer />
    </div>
  );
}
