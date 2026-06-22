import { useRef } from 'react';
import FeeCalculatorSection from '@/components/admissions/FeeCalculatorSection';
import SectionSearch from '@/components/shared/SectionSearch';
import SEOHead from '@/components/shared/SEOHead';

const FeeCalculatorPage = () => {
  const searchContainerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={searchContainerRef} className="animate-fadeIn pb-12 font-sans space-y-6">
      <SEOHead title="Fee Calculator" description="Estimate tuition and programme costs at Oxford Skills Center of Technology with our interactive fee calculator." />
      
      <SectionSearch containerRef={searchContainerRef} placeholder="Search fees, scholarships…" />
      <FeeCalculatorSection />
    </div>
  );
};

export default FeeCalculatorPage;
