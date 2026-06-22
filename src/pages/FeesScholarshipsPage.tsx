import { useRef } from 'react';
import FeesTab from '@/components/admissions/FeesTab';
import SectionSearch from '@/components/shared/SectionSearch';
import SEOHead from '@/components/shared/SEOHead';

const FeesScholarshipsPage = () => {
  const searchContainerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={searchContainerRef} className="animate-fadeIn pb-12 font-sans space-y-6">
      <SEOHead title="Fees & Scholarships" description="View tuition fees and scholarship opportunities available at Oxford Skills Center of Technology." />
      
      <SectionSearch containerRef={searchContainerRef} placeholder="Search fees, scholarships…" />
      <FeesTab />
    </div>
  );
};

export default FeesScholarshipsPage;
