import { useRef } from 'react';
import EntryRequirementsTab from '@/components/admissions/EntryRequirementsTab';
import SectionSearch from '@/components/shared/SectionSearch';
import SEOHead from '@/components/shared/SEOHead';

const EntryRequirementsPage = () => {
  const searchContainerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={searchContainerRef} className="animate-fadeIn pb-12 font-sans space-y-6">
      <SEOHead title="Entry Requirements" description="Review the entry requirements for undergraduate, postgraduate, diploma, and certificate programmes at Oxford Skills Center of Technology." />
      
      <SectionSearch containerRef={searchContainerRef} placeholder="Search entry requirements…" />
      <EntryRequirementsTab />
    </div>
  );
};

export default EntryRequirementsPage;
