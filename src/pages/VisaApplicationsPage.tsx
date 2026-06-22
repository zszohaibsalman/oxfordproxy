import { useRef } from 'react';
import VisaApplicationsSection from '@/components/admissions/VisaApplicationsSection';
import SectionSearch from '@/components/shared/SectionSearch';
import SEOHead from '@/components/shared/SEOHead';

const VisaApplicationsPage = () => {
  const searchContainerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={searchContainerRef} className="animate-fadeIn pb-12 font-sans space-y-6">
      <SEOHead title="Visa Applications" description="Guidance on UK student visa applications for international students enrolling at Oxford Skills Center of Technology." />
      
      <SectionSearch containerRef={searchContainerRef} placeholder="Search visa info…" />
      <VisaApplicationsSection />
    </div>
  );
};

export default VisaApplicationsPage;
