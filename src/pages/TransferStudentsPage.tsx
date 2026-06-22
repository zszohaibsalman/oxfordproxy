import { useRef } from 'react';
import TransferStudentsSection from '@/components/admissions/TransferStudentsSection';
import SectionSearch from '@/components/shared/SectionSearch';
import SEOHead from '@/components/shared/SEOHead';

const TransferStudentsPage = () => {
  const searchContainerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={searchContainerRef} className="space-y-6">
      <SEOHead title="Transfer Students" description="Information for transfer students applying to Oxford Skills Center of Technology — credit transfer, eligibility, and process." />
      
      <SectionSearch containerRef={searchContainerRef} placeholder="Search transfer policy…" />
      <TransferStudentsSection />
    </div>
  );
};

export default TransferStudentsPage;
