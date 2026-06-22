import { useRef } from 'react';
import VisitsSection from '@/components/admissions/VisitsSection';
import SectionSearch from '@/components/shared/SectionSearch';
import SEOHead from '@/components/shared/SEOHead';

const VisitsPage = () => {
  const searchContainerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={searchContainerRef} className="animate-fadeIn pb-12 font-sans space-y-6">
      <SEOHead title="Campus Visits" description="Plan a visit to Oxford Skills Center of Technology — book a campus tour and meet our admissions team." />
      
      <SectionSearch containerRef={searchContainerRef} placeholder="Search visits, tours…" />
      <VisitsSection />
    </div>
  );
};

export default VisitsPage;
