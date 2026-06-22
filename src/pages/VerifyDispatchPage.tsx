import { useParams } from 'react-router-dom';
import VerifyLetterPage from './VerifyLetterPage';
import VerifyAgentPage from './VerifyAgentPage';

/**
 * `/verify/:id` dispatcher:
 *  - OSCT-AGNT-XXXX  →  public agent partner verification
 *  - anything else   →  letter / document verification
 */
const VerifyDispatchPage = () => {
  const { id } = useParams<{ id: string }>();
  const isAgentCode = /^OSCT-AGNT-/i.test((id || '').trim());
  return isAgentCode ? <VerifyAgentPage /> : <VerifyLetterPage />;
};

export default VerifyDispatchPage;
