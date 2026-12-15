import {
  LandingNav,
  LandingHero,
  FeatureGrid,
  PricingSection,
  TestimonialCarousel,
  LandingFooter,
} from "@/app/components/landing";

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-stone-950">
      <LandingNav />
      <main>
        <LandingHero />
        <section id="features">
          <FeatureGrid />
        </section>
        <section id="pricing">
          <PricingSection />
        </section>
        <section id="testimonials">
          <TestimonialCarousel />
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
