import { useEffect } from 'react';
import { sq } from '@kopeja/shared';
import Benefits from './Benefits';
import ChickensSection from './ChickensSection';
import Contact from './Contact';
import CowsSection from './CowsSection';
import Faq from './Faq';
import Farm from './Farm';
import Features from './Features';
import Footer from './Footer';
import Header from './Header';
import Hero from './Hero';
import HowItWorks from './HowItWorks';
import Problem from './Problem';
import './landing.css';

/** Public marketing page at "/". */
export default function LandingPage() {
  useEffect(() => {
    const previous = document.title;
    document.title = sq.landing.meta.title;
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div id="top" className="min-h-dvh overflow-x-clip bg-cream-100">
      <Header />
      <main>
        <Hero />
        <Problem />
        <Features />
        <HowItWorks />
        <CowsSection />
        <ChickensSection />
        <Farm />
        <Benefits />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
