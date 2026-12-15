import type { LandingProps } from './shared';
import { LandingNav } from '@/components/landing/LandingNav';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingFeatures } from '@/components/landing/LandingFeatures';
import { LandingJournal } from '@/components/landing/LandingJournal';
import { LandingAnalytics } from '@/components/landing/LandingAnalytics';
import { LandingStatsBar } from '@/components/landing/LandingStatsBar';
import { LandingTestimonials } from '@/components/landing/LandingTestimonials';
import { LandingPricing } from '@/components/landing/LandingPricing';
import { LandingFaq } from '@/components/landing/LandingFaq';
import { LandingCta } from '@/components/landing/LandingCta';
import { LandingFooter } from '@/components/landing/LandingFooter';

export function LandingPageContent({ messages }: LandingProps) {
  const faqs = [
    { q: messages.faq_q1, a: messages.faq_a1 },
    { q: messages.faq_q2, a: messages.faq_a2 },
    { q: messages.faq_q3, a: messages.faq_a3 },
    { q: messages.faq_q4, a: messages.faq_a4 },
    { q: messages.faq_q5, a: messages.faq_a5 },
  ];

  const stats = [
    { num: '240+', label: messages.stats_centers },
    { num: '4 800', label: messages.stats_teachers },
    { num: '78k', label: messages.stats_students },
    { num: '99.97%', label: messages.stats_uptime },
  ];

  return (
    <div className="landing-surface bg-white text-[#0F1729] antialiased" style={{ fontFamily: 'var(--font-sans)' }}>
      <LandingNav messages={messages} />
      <LandingHero messages={messages} />
      <LandingFeatures messages={messages} />
      <LandingJournal messages={messages} />
      <LandingAnalytics messages={messages} />
      <LandingStatsBar stats={stats} />
      <LandingTestimonials messages={messages} />
      <LandingPricing messages={messages} />
      <LandingFaq messages={messages} faqs={faqs} />
      <LandingCta messages={messages} />
      <LandingFooter messages={messages} />
    </div>
  );
}
