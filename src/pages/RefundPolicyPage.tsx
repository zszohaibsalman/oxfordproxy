import { useRef } from 'react';
import RefundPolicySection from '@/components/admissions/RefundPolicySection';
import SectionSearch from '@/components/shared/SectionSearch';
import SEOHead from '@/components/shared/SEOHead';

const RefundPolicyPage = () => {
  const searchContainerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={searchContainerRef} className="animate-fadeIn pb-12 font-sans space-y-6">
      <SEOHead title="Refund Policy" description="Read the official refund policy for tuition and fees at Oxford Skills Center of Technology." />
      
      <SectionSearch containerRef={searchContainerRef} placeholder="Search refund policy…" />
      <RefundPolicySection />
    </div>
  );
};

export default RefundPolicyPage;
