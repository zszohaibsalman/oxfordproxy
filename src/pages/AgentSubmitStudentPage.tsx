import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import SEOHead from '@/components/shared/SEOHead';
import ApplyPage from './ApplyPage';

/**
 * Agent → "Submit Student Application"
 *
 * Architectural rule: there is exactly ONE student application form in the
 * project (ApplyPage). This page is just a thin wrapper that:
 *   1. Verifies the logged-in user is an approved agent.
 *   2. Renders the master ApplyPage form with the agent's code + user id
 *      passed as hidden props so the resulting submission is permanently
 *      tagged to the agent's commission ledger.
 */
const AgentSubmitStudentPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [agentCode, setAgentCode] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
      return;
    }
    if (user) checkAgent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const checkAgent = async () => {
    const { data } = await supabase
      .from('agent_applications')
      .select('agent_code, status')
      .eq('user_id', user!.id)
      .eq('status', 'approved')
      .limit(1) as any;
    if (!data || data.length === 0) {
      toast({
        title: 'Access denied',
        description: 'You must be an approved agent to submit students.',
        variant: 'destructive',
      });
      navigate('/agents/portal');
      return;
    }
    setAgentCode(data[0].agent_code);
    setLoading(false);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="animate-fadeIn pb-12 font-sans">
      <SEOHead
        title="Submit Student Application"
        description="Submit a new student application as an authorised agent of Oxford Skills Center of Technology."
      />

      <div className="max-w-3xl mx-auto px-2 sm:px-4 pt-4">
        <Button variant="ghost" onClick={() => navigate('/agents/portal')} className="mb-2">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Agent Portal
        </Button>
      </div>

      {/* Render the SAME global student application form, with hidden agent attribution. */}
      <ApplyPage agentCode={agentCode} agentUserId={user!.id} />
    </div>
  );
};

export default AgentSubmitStudentPage;
