import { supabase } from '@/integrations/supabase/client';

export type AgentPhaseName =
  | 'KYC Documents'
  | 'Letter of Agreement'
  | 'Agent ID & Certification';

const PORTAL_URL = `${typeof window !== 'undefined' ? window.location.origin : 'https://oxfordskillscenter.co.uk'}/agent-login`;

const buildHtml = (phase: AgentPhaseName, contactName?: string) => {
  const greeting = contactName ? `Dear ${contactName}` : 'Dear Applicant';
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f6f7fb;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7fb;padding:32px 0">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
        <tr><td style="background:linear-gradient(135deg,#0a1a3a,#122a5c);padding:24px 32px;color:#f5d77a">
          <div style="font-size:11px;letter-spacing:5px;text-transform:uppercase;font-weight:700;color:#d4af37">Oxford Skills Center of Technology</div>
          <div style="font-size:20px;font-weight:700;margin-top:6px;color:#ffffff">Application Update</div>
        </td></tr>
        <tr><td style="padding:28px 32px">
          <p style="margin:0 0 12px 0;font-size:15px">${greeting},</p>
          <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6">
            Great news! The Admin team has successfully reviewed and completed
            <strong>${phase}</strong> of your onboarding process.
          </p>
          <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6">
            Please log in to your Agent Portal to view the changes and proceed with your application.
          </p>
          <p style="margin:0 0 24px 0">
            <a href="${PORTAL_URL}" style="display:inline-block;background:#0a1a3a;color:#f5d77a;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;letter-spacing:0.5px">Open Agent Portal</a>
          </p>
          <p style="margin:0;font-size:12px;color:#64748b">If the button doesn't work, paste this link into your browser:<br/><a href="${PORTAL_URL}" style="color:#0a1a3a">${PORTAL_URL}</a></p>
        </td></tr>
        <tr><td style="padding:18px 32px;background:#f8fafc;border-top:1px solid #e5e7eb;font-size:11px;color:#64748b">
          OSCT Admissions Office · United Kingdom
        </td></tr>
      </table>
    </td></tr>
  </table></body></html>`;
};

/**
 * Inserts an automated milestone notification email into mail_queue.
 * Failures are swallowed (logged to console) so they never block the
 * underlying admin action that triggered them.
 */
export async function notifyAgentPhaseCompleted(
  phase: AgentPhaseName,
  recipientEmail?: string | null,
  contactName?: string | null,
): Promise<void> {
  if (!recipientEmail) return;
  try {
    const subject = `Application Update: Phase ${phase} Completed`;
    const html_content = buildHtml(phase, contactName || undefined);
    const { error } = await (supabase.from('mail_queue').insert({
      recipient_email: recipientEmail,
      subject,
      html_content,
      status: 'pending',
    }) as any);
    if (error) console.warn('[agentNotifications] queue insert failed:', error.message);
  } catch (e) {
    console.warn('[agentNotifications] unexpected error:', e);
  }
}
