-- Agent onboarding email trigger
-- Fires when an agent_application status transitions to 'approved'.
-- Sends a welcome/onboarding email via the existing pgmq transactional_emails queue.

CREATE OR REPLACE FUNCTION public.handle_agent_approved_onboarding_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email          TEXT;
  v_contact_person TEXT;
  v_first_name     TEXT;
  v_company        TEXT;
  v_agent_code     TEXT;
  v_commission     TEXT;
  v_message_id     TEXT;
  v_subject        TEXT;
  v_html           TEXT;
  v_portal_url     TEXT := 'https://www.oxfordskillscenter.co.uk/agent-portal';
  v_website_url    TEXT := 'https://www.oxfordskillscenter.co.uk';
BEGIN
  -- Only fire on a genuine status transition TO 'approved'
  IF NEW.status <> 'approved' OR OLD.status = 'approved' THEN
    RETURN NEW;
  END IF;

  -- Deduplicate: never send twice for the same application
  IF EXISTS (
    SELECT 1 FROM public.email_send_log
    WHERE message_id = 'agent-onboarding-' || NEW.id::TEXT
    AND   status IN ('pending', 'sent')
  ) THEN
    RETURN NEW;
  END IF;

  v_email          := NEW.email;
  v_contact_person := COALESCE(NULLIF(TRIM(NEW.contact_person), ''), 'Agent');
  v_first_name     := SPLIT_PART(v_contact_person, ' ', 1);
  v_company        := COALESCE(NULLIF(TRIM(NEW.company_name), ''), 'Your Agency');
  v_agent_code     := COALESCE(NEW.agent_code, 'TBC');
  v_commission     := TRIM(TO_CHAR(COALESCE(NEW.commission_rate, 10), 'FM990.00')) || '%';
  v_message_id     := 'agent-onboarding-' || NEW.id::TEXT;
  v_subject        := 'Congratulations! You are now an Official OSCT Agent – ' || v_company;

  v_html := '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OSCT Agent Onboarding</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">

        <!-- Header -->
        <tr>
          <td style="background-color:#0f2540;padding:36px 40px;text-align:center;">
            <h1 style="color:#ffffff;font-size:20px;margin:0 0 4px;letter-spacing:0.5px;">Oxford Skills Center of Technology</h1>
            <p style="color:#93c5fd;font-size:12px;margin:0;letter-spacing:1px;text-transform:uppercase;">Official Agent Partnership</p>
          </td>
        </tr>

        <!-- Celebration banner -->
        <tr>
          <td style="background:linear-gradient(135deg,#16a34a,#15803d);padding:28px 40px;text-align:center;">
            <p style="font-size:40px;margin:0 0 8px;">&#127881;</p>
            <h2 style="color:#ffffff;font-size:20px;margin:0 0 6px;font-weight:800;">Congratulations, ' || v_first_name || '!</h2>
            <p style="color:#bbf7d0;font-size:14px;margin:0;line-height:1.6;">
              <strong>' || v_company || '</strong> has been approved as an official<br/>Oxford Skills Center of Technology representative.
            </p>
          </td>
        </tr>

        <!-- Agent code hero -->
        <tr>
          <td style="padding:32px 40px 0;text-align:center;">
            <p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;margin:0 0 8px;">Your Unique Agent Code</p>
            <div style="display:inline-block;background-color:#f0fdf4;border:2.5px dashed #22c55e;border-radius:12px;padding:16px 40px;">
              <span style="font-family:''Courier New'',monospace;font-size:30px;font-weight:900;color:#15803d;letter-spacing:4px;">' || v_agent_code || '</span>
            </div>
            <p style="color:#94a3b8;font-size:11px;margin:10px 0 0;">Use this code in the agent portal whenever you submit student applications.</p>
          </td>
        </tr>

        <!-- Details grid -->
        <tr>
          <td style="padding:24px 40px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
              <tr>
                <td width="50%" style="padding:18px 20px;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;vertical-align:top;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin:0 0 4px;">Agent</p>
                  <p style="color:#0f172a;font-size:14px;font-weight:700;margin:0;">' || v_contact_person || '</p>
                </td>
                <td width="50%" style="padding:18px 20px;border-bottom:1px solid #e2e8f0;vertical-align:top;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin:0 0 4px;">Agency</p>
                  <p style="color:#0f172a;font-size:14px;font-weight:700;margin:0;">' || v_company || '</p>
                </td>
              </tr>
              <tr>
                <td style="padding:18px 20px;border-right:1px solid #e2e8f0;vertical-align:top;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin:0 0 4px;">Commission Rate</p>
                  <p style="color:#16a34a;font-size:18px;font-weight:900;margin:0;">' || v_commission || '</p>
                  <p style="color:#94a3b8;font-size:10px;margin:2px 0 0;">per enrolled student</p>
                </td>
                <td style="padding:18px 20px;vertical-align:top;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin:0 0 4px;">Email on File</p>
                  <p style="color:#0f172a;font-size:13px;font-weight:600;margin:0;word-break:break-all;">' || v_email || '</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- What to do next -->
        <tr>
          <td style="padding:24px 40px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;">
              <tr>
                <td style="padding:20px 24px;">
                  <p style="color:#1d4ed8;font-size:13px;font-weight:800;margin:0 0 14px;">&#128640; Getting Started — What to do now</p>
                  <table cellpadding="0" cellspacing="0" style="width:100%;">
                    <tr>
                      <td style="padding:4px 0;">
                        <table cellpadding="0" cellspacing="0"><tr>
                          <td style="width:28px;vertical-align:top;padding-top:1px;">
                            <div style="width:20px;height:20px;background-color:#1d4ed8;color:#fff;border-radius:50%;text-align:center;font-size:10px;font-weight:800;line-height:20px;">1</div>
                          </td>
                          <td style="color:#1e40af;font-size:13px;line-height:1.6;padding-left:4px;">
                            <strong>Log in</strong> to the OSCT Agent Portal using your registered email and password.
                          </td>
                        </tr></table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;">
                        <table cellpadding="0" cellspacing="0"><tr>
                          <td style="width:28px;vertical-align:top;padding-top:1px;">
                            <div style="width:20px;height:20px;background-color:#1d4ed8;color:#fff;border-radius:50%;text-align:center;font-size:10px;font-weight:800;line-height:20px;">2</div>
                          </td>
                          <td style="color:#1e40af;font-size:13px;line-height:1.6;padding-left:4px;">
                            <strong>Review the Agent Portal</strong> — see your dashboard, students, and commission tracker.
                          </td>
                        </tr></table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;">
                        <table cellpadding="0" cellspacing="0"><tr>
                          <td style="width:28px;vertical-align:top;padding-top:1px;">
                            <div style="width:20px;height:20px;background-color:#1d4ed8;color:#fff;border-radius:50%;text-align:center;font-size:10px;font-weight:800;line-height:20px;">3</div>
                          </td>
                          <td style="color:#1e40af;font-size:13px;line-height:1.6;padding-left:4px;">
                            <strong>Start submitting students</strong> using your agent code: <code style="background:#dbeafe;padding:1px 6px;border-radius:4px;font-weight:800;">' || v_agent_code || '</code>
                          </td>
                        </tr></table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;">
                        <table cellpadding="0" cellspacing="0"><tr>
                          <td style="width:28px;vertical-align:top;padding-top:1px;">
                            <div style="width:20px;height:20px;background-color:#1d4ed8;color:#fff;border-radius:50%;text-align:center;font-size:10px;font-weight:800;line-height:20px;">4</div>
                          </td>
                          <td style="color:#1e40af;font-size:13px;line-height:1.6;padding-left:4px;">
                            <strong>Track your commission</strong> — commissions are calculated and logged per enrolled student.
                          </td>
                        </tr></table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- CTA button -->
        <tr>
          <td style="padding:28px 40px 0;text-align:center;">
            <a href="' || v_portal_url || '" style="display:inline-block;background-color:#16a34a;color:#ffffff;font-size:15px;font-weight:800;padding:16px 48px;border-radius:10px;text-decoration:none;letter-spacing:0.3px;">
              Open My Agent Portal &#8594;
            </a>
            <p style="color:#94a3b8;font-size:11px;margin:12px 0 0;">
              Portal URL: <a href="' || v_portal_url || '" style="color:#0ea5e9;text-decoration:none;">' || v_portal_url || '</a>
            </p>
          </td>
        </tr>

        <!-- Resources section -->
        <tr>
          <td style="padding:24px 40px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fff7ed;border:1px solid #fed7aa;border-radius:10px;">
              <tr>
                <td style="padding:20px 24px;">
                  <p style="color:#c2410c;font-size:13px;font-weight:800;margin:0 0 10px;">&#128196; Agent Resources</p>
                  <p style="color:#9a3412;font-size:12px;margin:0 0 6px;line-height:1.7;">
                    &#9679; View our full programme catalogue at
                    <a href="' || v_website_url || '/programs" style="color:#c2410c;font-weight:600;">' || v_website_url || '/programs</a>
                  </p>
                  <p style="color:#9a3412;font-size:12px;margin:0 0 6px;line-height:1.7;">
                    &#9679; Admissions requirements and intake dates available in the portal
                  </p>
                  <p style="color:#9a3412;font-size:12px;margin:0;line-height:1.7;">
                    &#9679; Commission is paid monthly for all enrolled students from your submissions
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Support -->
        <tr>
          <td style="padding:24px 40px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fefce8;border:1px solid #fde68a;border-radius:10px;">
              <tr>
                <td style="padding:16px 24px;">
                  <p style="color:#92400e;font-size:13px;font-weight:800;margin:0 0 8px;">&#128222; Your Dedicated Support</p>
                  <p style="color:#78350f;font-size:12px;line-height:1.8;margin:0;">
                    &#9993; Agent Relations: <a href="mailto:agents@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:700;">agents@oxfordskillscenter.co.uk</a><br/>
                    &#9993; Admissions: <a href="mailto:admissions@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:700;">admissions@oxfordskillscenter.co.uk</a><br/>
                    &#128222; Phone: <a href="tel:+447782274482" style="color:#92400e;font-weight:700;">+44 7782 274482</a><br/>
                    &#127760; Website: <a href="' || v_website_url || '" style="color:#92400e;font-weight:700;">www.oxfordskillscenter.co.uk</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background-color:#f8fafc;padding:24px 40px;text-align:center;margin-top:32px;border-top:1px solid #e2e8f0;margin-top:32px;">
            <p style="color:#94a3b8;font-size:11px;margin:0 0 4px;">This email was sent to <strong>' || v_email || '</strong> because your agent application was approved.</p>
            <p style="color:#cbd5e1;font-size:10px;margin:0;">&#169; 2026 Oxford Skills Center of Technology LTD &middot; 20 Bardwell Rd, Oxford OX2 6SR, UK</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>';

  -- Enqueue into the transactional email queue (same as welcome email)
  PERFORM pgmq.send(
    'transactional_emails',
    jsonb_build_object(
      'message_id', v_message_id,
      'to',         v_email,
      'subject',    v_subject,
      'html',       v_html,
      'from',       'Oxford Skills Center <admissions@notify.oxfordskillscenter.co.uk>'
    )
  );

  -- Audit log entry
  INSERT INTO public.email_send_log(message_id, template_name, recipient_email, status, metadata)
  VALUES (
    v_message_id,
    'agent_onboarding',
    v_email,
    'pending',
    jsonb_build_object(
      'application_id',  NEW.id,
      'agent_code',      v_agent_code,
      'company_name',    v_company,
      'contact_person',  v_contact_person,
      'commission_rate', NEW.commission_rate
    )
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'agent onboarding email trigger error for application %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- Attach trigger: fires on UPDATE of agent_applications
DROP TRIGGER IF EXISTS on_agent_application_approved_onboarding ON public.agent_applications;
CREATE TRIGGER on_agent_application_approved_onboarding
  AFTER UPDATE ON public.agent_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_agent_approved_onboarding_email();

-- ---------------------------------------------------------------
-- Manual resend helper: callable by admin via supabase.rpc()
-- Creates a fresh message_id (with timestamp) to bypass deduplication.
-- ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.resend_agent_onboarding_email(application_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  app              RECORD;
  v_email          TEXT;
  v_contact_person TEXT;
  v_first_name     TEXT;
  v_company        TEXT;
  v_agent_code     TEXT;
  v_commission     TEXT;
  v_message_id     TEXT;
  v_subject        TEXT;
  v_html           TEXT;
  v_portal_url     TEXT := 'https://www.oxfordskillscenter.co.uk/agent-portal';
  v_website_url    TEXT := 'https://www.oxfordskillscenter.co.uk';
BEGIN
  SELECT * INTO app FROM public.agent_applications WHERE id = application_id;
  IF NOT FOUND THEN RETURN 'error: application not found'; END IF;
  IF app.status <> 'approved' THEN RETURN 'error: application not yet approved'; END IF;

  v_email          := app.email;
  v_contact_person := COALESCE(NULLIF(TRIM(app.contact_person), ''), 'Agent');
  v_first_name     := SPLIT_PART(v_contact_person, ' ', 1);
  v_company        := COALESCE(NULLIF(TRIM(app.company_name), ''), 'Your Agency');
  v_agent_code     := COALESCE(app.agent_code, 'TBC');
  v_commission     := TRIM(TO_CHAR(COALESCE(app.commission_rate, 10), 'FM990.00')) || '%';
  -- Unique message_id per resend attempt to bypass deduplication
  v_message_id     := 'agent-onboarding-resend-' || application_id::TEXT || '-' || EXTRACT(EPOCH FROM now())::BIGINT::TEXT;
  v_subject        := '[Resent] Welcome as an Official OSCT Agent – ' || v_company;

  -- Re-use the same HTML generation (simplified inline)
  v_html := '<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;">'
    || '<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;"><tr><td align="center">'
    || '<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden;">'
    || '<tr><td style="background:#0f2540;padding:32px 40px;text-align:center;">'
    || '<h1 style="color:#fff;font-size:20px;margin:0;">Oxford Skills Center of Technology</h1>'
    || '<p style="color:#93c5fd;font-size:12px;margin:4px 0 0;">Official Agent Partnership — Onboarding</p></td></tr>'
    || '<tr><td style="background:linear-gradient(135deg,#16a34a,#15803d);padding:24px 40px;text-align:center;">'
    || '<h2 style="color:#fff;font-size:18px;margin:0;">Welcome, ' || v_first_name || '!</h2>'
    || '<p style="color:#bbf7d0;font-size:13px;margin:6px 0 0;">' || v_company || ' — Approved OSCT Representative</p></td></tr>'
    || '<tr><td style="padding:32px 40px;text-align:center;">'
    || '<p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;margin:0 0 8px;">Your Agent Code</p>'
    || '<div style="background:#f0fdf4;border:2.5px dashed #22c55e;border-radius:12px;padding:14px 40px;display:inline-block;">'
    || '<span style="font-family:''Courier New'',monospace;font-size:28px;font-weight:900;color:#15803d;letter-spacing:4px;">' || v_agent_code || '</span></div>'
    || '<p style="color:#94a3b8;font-size:11px;margin:10px 0 0;">Commission Rate: <strong style="color:#16a34a;">' || v_commission || '</strong></p>'
    || '<br/><a href="' || v_portal_url || '" style="display:inline-block;background:#16a34a;color:#fff;font-size:14px;font-weight:800;padding:14px 44px;border-radius:10px;text-decoration:none;">Open Agent Portal →</a>'
    || '</td></tr>'
    || '<tr><td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">'
    || '<p style="color:#94a3b8;font-size:10px;margin:0;">© 2026 Oxford Skills Center of Technology LTD · 20 Bardwell Rd, Oxford OX2 6SR, UK</p>'
    || '</td></tr></table></td></tr></table></body></html>';

  PERFORM pgmq.send(
    'transactional_emails',
    jsonb_build_object(
      'message_id', v_message_id,
      'to',         v_email,
      'subject',    v_subject,
      'html',       v_html,
      'from',       'Oxford Skills Center <admissions@notify.oxfordskillscenter.co.uk>'
    )
  );

  INSERT INTO public.email_send_log(message_id, template_name, recipient_email, status, metadata)
  VALUES (
    v_message_id, 'agent_onboarding_resend', v_email, 'pending',
    jsonb_build_object('application_id', application_id, 'agent_code', v_agent_code, 'company_name', v_company, 'resent_at', now())
  );

  RETURN 'ok: queued to ' || v_email;
EXCEPTION WHEN OTHERS THEN
  RETURN 'error: ' || SQLERRM;
END;
$$;

-- Grant execute to authenticated users (admin check enforced in the calling code)
GRANT EXECUTE ON FUNCTION public.resend_agent_onboarding_email(uuid) TO authenticated;
