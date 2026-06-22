-- Trigger-based status notification email.
-- Fires on UPDATE to student_applications when status changes,
-- enqueues an HTML email into pgmq so process-email-queue picks it up.

CREATE OR REPLACE FUNCTION public.handle_application_status_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email          TEXT;
  v_first_name     TEXT;
  v_last_name      TEXT;
  v_full_name      TEXT;
  v_ref            TEXT;
  v_course         TEXT;
  v_status         TEXT;
  v_label          TEXT;
  v_emoji          TEXT;
  v_color          TEXT;
  v_description    TEXT;
  v_action         TEXT;
  v_message_id     TEXT;
  v_subject        TEXT;
  v_html           TEXT;
  v_login_url      TEXT := 'https://www.oxfordskillscenter.co.uk/auth';
  v_website_url    TEXT := 'https://www.oxfordskillscenter.co.uk';
BEGIN
  -- Only fire when status actually changes
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Skip if no email
  IF NEW.email IS NULL OR NEW.email = '' THEN
    RETURN NEW;
  END IF;

  v_email      := NEW.email;
  v_first_name := COALESCE(NEW.first_name, '');
  v_last_name  := COALESCE(NEW.last_name, '');
  v_full_name  := TRIM(v_first_name || ' ' || v_last_name);
  IF v_full_name = '' THEN v_full_name := 'Applicant'; END IF;
  v_ref    := COALESCE(NEW.reference_number, '—');
  v_course := COALESCE(NEW.course_name, 'your chosen programme');
  v_status := LOWER(NEW.status);

  -- Map status to display info
  CASE v_status
    WHEN 'application received' THEN
      v_label := 'Application Received';
      v_emoji := '&#128203;';
      v_color := '#3b82f6';
      v_description := 'We have received your application and it is now in our admissions queue. Our team will begin reviewing your documents shortly.';
      v_action := 'No action is required from you at this stage. We will be in touch soon.';
    WHEN 'under review' THEN
      v_label := 'Under Review';
      v_emoji := '&#128269;';
      v_color := '#f59e0b';
      v_description := 'Your application is currently being reviewed by our admissions team. We are assessing your qualifications and documents.';
      v_action := 'Please ensure all your documents are complete and accurate. You may be contacted if additional information is required.';
    WHEN 'under analysis' THEN
      v_label := 'Under Analysis';
      v_emoji := '&#128202;';
      v_color := '#f97316';
      v_description := 'Your application is undergoing a detailed analysis by our senior admissions team. This is a positive step forward.';
      v_action := 'No action is required at this time. We will update you when the analysis is complete.';
    WHEN 'conditional letter issued' THEN
      v_label := 'Conditional Offer Letter Issued';
      v_emoji := '&#127881;';
      v_color := '#8b5cf6';
      v_description := 'Congratulations! We are pleased to offer you a conditional place at Oxford Skills Center of Technology. A Conditional Offer Letter has been generated for your application.';
      v_action := 'Please log in to your student portal to view and download your Conditional Offer Letter. Review the conditions carefully and contact us if you have any questions.';
    WHEN 'fee slip issued' THEN
      v_label := 'Fee Slip Issued';
      v_emoji := '&#128179;';
      v_color := '#06b6d4';
      v_description := 'A Fee Slip has been issued for your application. This outlines the fees due and payment instructions to secure your place.';
      v_action := 'Please log in to your student portal to view your Fee Slip and make the required payment by the deadline stated in the document.';
    WHEN 'unconditional issued' THEN
      v_label := 'Unconditional Offer Issued';
      v_emoji := '&#127942;';
      v_color := '#10b981';
      v_description := 'Congratulations! All conditions have been met and we are delighted to offer you an unconditional place at Oxford Skills Center of Technology.';
      v_action := 'Please log in to your student portal to download your Unconditional Offer Letter. This is your confirmation of a firm place on your chosen programme.';
    WHEN 'cas statement issued' THEN
      v_label := 'CAS Statement Issued';
      v_emoji := '&#127760;';
      v_color := '#0ea5e9';
      v_description := 'Your CAS (Confirmation of Acceptance for Studies) Statement has been issued. This is required for your UK Student visa application.';
      v_action := 'Please log in to your student portal to download your CAS Statement and use it in your visa application immediately.';
    WHEN 'rejected' THEN
      v_label := 'Application Outcome';
      v_emoji := '&#128221;';
      v_color := '#ef4444';
      v_description := 'Following careful review of your application, we regret that we are unable to offer you a place at this time. We appreciate your interest in Oxford Skills Center of Technology.';
      v_action := 'If you would like feedback on your application or wish to discuss alternative options, please contact our admissions team.';
    WHEN 'enrolled' THEN
      v_label := 'Enrolled — Welcome!';
      v_emoji := '&#127891;';
      v_color := '#10b981';
      v_description := 'Congratulations! You are now officially enrolled at Oxford Skills Center of Technology. We are thrilled to welcome you to our academic community.';
      v_action := 'Please log in to your student portal to access your timetable, student ID, and orientation information.';
    WHEN 'deferred' THEN
      v_label := 'Application Deferred';
      v_emoji := '&#128197;';
      v_color := '#6366f1';
      v_description := 'Your application has been deferred to a later intake. We look forward to welcoming you in the upcoming academic period.';
      v_action := 'Please contact our admissions team to confirm your preferred deferred intake date.';
    ELSE
      v_label := INITCAP(NEW.status);
      v_emoji := '&#128338;';
      v_color := '#64748b';
      v_description := 'Your application status has been updated. Please log in to your student portal to view the latest details.';
      v_action := 'Log in to your student portal to see the full details of this update.';
  END CASE;

  v_message_id := 'status-' || NEW.id::TEXT || '-' || REPLACE(v_status, ' ', '-');
  v_subject    := 'Application Update: ' || v_label || ' — ' || v_ref || ' | OSCT';

  v_html := '<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);">
        <tr>
          <td style="background-color:#1a3a5c;padding:32px 40px;text-align:center;">
            <h1 style="color:#ffffff;font-size:20px;margin:0 0 4px;">Oxford Skills Center of Technology</h1>
            <p style="color:#93c5fd;font-size:12px;margin:0;">Application Status Notification</p>
          </td>
        </tr>
        <tr>
          <td style="background-color:' || v_color || '18;border-bottom:3px solid ' || v_color || ';padding:20px 40px;text-align:center;">
            <p style="font-size:32px;margin:0 0 6px;">' || v_emoji || '</p>
            <p style="color:' || v_color || ';font-size:17px;font-weight:bold;margin:0;">' || v_label || '</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 40px;">
            <h2 style="color:#1e293b;font-size:17px;margin:0 0 14px;">Dear ' || v_full_name || ',</h2>
            <p style="color:#475569;font-size:14px;line-height:1.8;margin:0 0 20px;">' || v_description || '</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:0 0 20px;">
              <tr><td style="padding:18px 24px;">
                <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px;font-weight:600;">Application Details</p>
                <p style="color:#64748b;font-size:11px;margin:0;">Reference Number</p>
                <p style="color:#1e293b;font-size:14px;font-weight:700;margin:2px 0 10px;font-family:monospace;">' || v_ref || '</p>
                <p style="color:#64748b;font-size:11px;margin:0;">Programme</p>
                <p style="color:#1e293b;font-size:13px;font-weight:600;margin:2px 0 10px;">' || v_course || '</p>
                <p style="color:#64748b;font-size:11px;margin:0;">Current Status</p>
                <p style="display:inline-block;background-color:' || v_color || '20;color:' || v_color || ';font-size:12px;font-weight:700;padding:4px 12px;border-radius:20px;margin:4px 0 0;border:1px solid ' || v_color || '40;">' || v_label || '</p>
              </td></tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;margin:0 0 24px;">
              <tr><td style="padding:16px 20px;">
                <p style="color:#1d4ed8;font-size:13px;font-weight:700;margin:0 0 6px;">What should you do?</p>
                <p style="color:#1e40af;font-size:13px;line-height:1.7;margin:0;">' || v_action || '</p>
              </td></tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
              <tr><td align="center">
                <a href="' || v_login_url || '" style="display:inline-block;background-color:#1a3a5c;color:#ffffff;font-size:14px;font-weight:bold;padding:13px 36px;border-radius:8px;text-decoration:none;">
                  View Application in Portal &rarr;
                </a>
              </td></tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef9ec;border:1px solid #fde68a;border-radius:8px;">
              <tr><td style="padding:14px 20px;">
                <p style="color:#92400e;font-size:12px;font-weight:700;margin:0 0 6px;">Need Help?</p>
                <p style="color:#78350f;font-size:12px;line-height:1.7;margin:0;">
                  &#9993; <a href="mailto:admissions@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:600;">admissions@oxfordskillscenter.co.uk</a><br/>
                  &#128222; <a href="tel:+447782274482" style="color:#92400e;font-weight:600;">+44 7782 274482</a><br/>
                  &#127760; <a href="' || v_website_url || '" style="color:#92400e;font-weight:600;">www.oxfordskillscenter.co.uk</a>
                </p>
              </td></tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f8fafc;padding:16px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="color:#94a3b8;font-size:11px;margin:0;">&#169; 2026 Oxford Skills Center of Technology LTD. All rights reserved.</p>
            <p style="color:#cbd5e1;font-size:10px;margin:4px 0 0;">20 Bardwell Rd, Oxford OX2 6SR, UK</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>';

  -- Enqueue to pgmq — process-email-queue picks this up automatically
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

  -- Audit log
  INSERT INTO public.email_send_log(message_id, template_name, recipient_email, status, metadata)
  VALUES (
    v_message_id,
    'status_notification',
    v_email,
    'pending',
    jsonb_build_object(
      'application_id',  NEW.id,
      'reference_number', v_ref,
      'old_status',      OLD.status,
      'new_status',      NEW.status
    )
  )
  ON CONFLICT DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'status notification trigger error for app %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- Drop and recreate trigger
DROP TRIGGER IF EXISTS on_application_status_changed ON public.student_applications;
CREATE TRIGGER on_application_status_changed
  AFTER UPDATE OF status ON public.student_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_application_status_email();
