import { useRef } from 'react';
import AgentsSection from '@/components/admissions/AgentsSection';
import SectionSearch from '@/components/shared/SectionSearch';
import SEOHead from '@/components/shared/SEOHead';

const AgentsPage = () => {
  const searchContainerRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={searchContainerRef} className="animate-fadeIn pb-12 font-sans space-y-6">
      <SEOHead
        title="Agent Partnership | Oxford Skills Center of Technology"
        description="Become an authorised education agent for Oxford Skills Center of Technology LTD. Join our global network and help international students access UK vocational and degree programmes."
        path="/admissions/agents"
        imageUrl="https://images.unsplash.com/photo-1521791055366-0d553872125f?auto=format&fit=crop&q=80&w=1200"
        imageAlt="Authorised Education Agents and Representatives for Oxford Skills Center of Technology"
      />
      <SectionSearch containerRef={searchContainerRef} placeholder="Search agent info…" />
      <AgentsSection />
    </div>
  );
};

export default AgentsPage;
