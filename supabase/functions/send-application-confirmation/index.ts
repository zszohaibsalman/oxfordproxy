import { createClient } from 'npm:@supabase/supabase-js@2'
import { sendEmail } from '../_shared/send-email.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { email, first_name, last_name, reference_number, course_name, submitted_at } = await req.json()

    if (!email || !reference_number) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const applicantName = `${first_name || ''} ${last_name || ''}`.trim() || 'Applicant'
    const programme = course_name || 'Programme not specified'

    // Format submission date & time (UK format)
    const submissionDate = submitted_at ? new Date(submitted_at) : new Date()
    const formattedDate = submissionDate.toLocaleDateString('en-GB', {
      day: '2-digit', month: 'long', year: 'numeric'
    })
    const formattedTime = submissionDate.toLocaleTimeString('en-GB', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short'
    })

    const websiteUrl = 'https://www.oxfordskillscenter.co.uk'
    const trackingUrl = `${websiteUrl}/admissions`

    const htmlContent = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr>
          <td style="background-color:#1a3a5c;padding:36px 40px;text-align:center;">
            <h1 style="color:#ffffff;font-size:22px;margin:0 0 4px;letter-spacing:0.5px;">Oxford Skills Center of Technology</h1>
            <p style="color:#93c5fd;font-size:13px;margin:0;">Application Confirmation</p>
          </td>
        </tr>

        <!-- Green success banner -->
        <tr>
          <td style="background-color:#f0fdf4;border-bottom:1px solid #bbf7d0;padding:16px 40px;text-align:center;">
            <p style="color:#166534;font-size:14px;font-weight:bold;margin:0;">&#10003;&nbsp; Your application has been successfully received</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:36px 40px;">
            <h2 style="color:#1e293b;font-size:18px;margin:0 0 12px;">Dear ${applicantName},</h2>
            <p style="color:#475569;font-size:14px;line-height:1.7;margin:0 0 24px;">
              Thank you for applying to <strong>Oxford Skills Center of Technology LTD</strong>. 
              We have received your application and it is now under review by our admissions team. 
              Please keep your reference number safe — you will need it to track your application.
            </p>

            <!-- Reference Number Box -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:2px solid #3b82f6;border-radius:10px;margin:0 0 8px;">
              <tr>
                <td style="padding:24px;text-align:center;">
                  <p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;margin:0 0 8px;font-weight:600;">Your Application Reference Number</p>
                  <p style="color:#1d4ed8;font-size:28px;font-weight:bold;margin:0;letter-spacing:2px;font-family:'Courier New',monospace;">${reference_number}</p>
                  <p style="color:#94a3b8;font-size:11px;margin:10px 0 0;">Keep this number — you will need it to track your application</p>
                </td>
              </tr>
            </table>

            <!-- Submission Date/Time -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:0 0 28px;">
              <tr>
                <td style="padding:16px 20px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="color:#94a3b8;font-size:12px;padding:5px 0;width:40%;">Applicant Name</td>
                      <td style="color:#1e293b;font-size:13px;font-weight:600;padding:5px 0;text-align:right;">${applicantName}</td>
                    </tr>
                    <tr>
                      <td style="color:#94a3b8;font-size:12px;padding:5px 0;">Programme Applied</td>
                      <td style="color:#1e293b;font-size:13px;font-weight:600;padding:5px 0;text-align:right;">${programme}</td>
                    </tr>
                    <tr>
                      <td style="color:#94a3b8;font-size:12px;padding:5px 0;">Date of Submission</td>
                      <td style="color:#1e293b;font-size:13px;font-weight:600;padding:5px 0;text-align:right;">${formattedDate}</td>
                    </tr>
                    <tr>
                      <td style="color:#94a3b8;font-size:12px;padding:5px 0;">Time of Submission</td>
                      <td style="color:#1e293b;font-size:13px;font-weight:600;padding:5px 0;text-align:right;">${formattedTime}</td>
                    </tr>
                    <tr>
                      <td style="color:#94a3b8;font-size:12px;padding:5px 0;">Application Status</td>
                      <td style="padding:5px 0;text-align:right;">
                        <span style="background-color:#fef3c7;color:#d97706;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;">Submitted — Under Review</span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <!-- Tracking Guide Section -->
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:10px;margin:0 0 28px;overflow:hidden;">
              <tr>
                <td style="background-color:#1a3a5c;padding:14px 20px;">
                  <p style="color:#ffffff;font-size:14px;font-weight:bold;margin:0;">How to Track & Check Your Application</p>
                </td>
              </tr>
              <tr>
                <td style="padding:20px;">
                  <!-- Step 1 -->
                  <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">
                    <tr>
                      <td style="width:32px;vertical-align:top;">
                        <div style="width:26px;height:26px;background-color:#1a3a5c;border-radius:50%;text-align:center;line-height:26px;color:#ffffff;font-size:12px;font-weight:bold;">1</div>
                      </td>
                      <td style="padding-left:12px;vertical-align:top;">
                        <p style="color:#1e293b;font-size:13px;font-weight:700;margin:0 0 3px;">Visit Our Website</p>
                        <p style="color:#64748b;font-size:12px;margin:0;line-height:1.6;">
                          Go to <a href="${websiteUrl}" style="color:#1d4ed8;font-weight:600;">${websiteUrl}</a> and click on <strong>"Admissions"</strong> in the main navigation menu, or click the button below.
                        </p>
                      </td>
                    </tr>
                  </table>
                  <!-- Step 2 -->
                  <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">
                    <tr>
                      <td style="width:32px;vertical-align:top;">
                        <div style="width:26px;height:26px;background-color:#1a3a5c;border-radius:50%;text-align:center;line-height:26px;color:#ffffff;font-size:12px;font-weight:bold;">2</div>
                      </td>
                      <td style="padding-left:12px;vertical-align:top;">
                        <p style="color:#1e293b;font-size:13px;font-weight:700;margin:0 0 3px;">Go to "Track Application"</p>
                        <p style="color:#64748b;font-size:12px;margin:0;line-height:1.6;">
                          On the Admissions page, find the <strong>"Track Your Application"</strong> section. Enter your reference number: <strong style="color:#1d4ed8;font-family:'Courier New',monospace;">${reference_number}</strong>
                        </p>
                      </td>
                    </tr>
                  </table>
                  <!-- Step 3 -->
                  <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">
                    <tr>
                      <td style="width:32px;vertical-align:top;">
                        <div style="width:26px;height:26px;background-color:#1a3a5c;border-radius:50%;text-align:center;line-height:26px;color:#ffffff;font-size:12px;font-weight:bold;">3</div>
                      </td>
                      <td style="padding-left:12px;vertical-align:top;">
                        <p style="color:#1e293b;font-size:13px;font-weight:700;margin:0 0 3px;">Check Your Status</p>
                        <p style="color:#64748b;font-size:12px;margin:0;line-height:1.6;">
                          Your application will move through these stages:
                        </p>
                        <table width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 0;">
                          <tr>
                            <td style="padding:3px 0;">
                              <span style="background:#fef3c7;color:#d97706;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;">Submitted</span>
                              <span style="color:#94a3b8;font-size:11px;margin-left:8px;">→ Your application has been received</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:3px 0;">
                              <span style="background:#dbeafe;color:#1d4ed8;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;">Under Review</span>
                              <span style="color:#94a3b8;font-size:11px;margin-left:8px;">→ Admissions team is reviewing</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:3px 0;">
                              <span style="background:#f3e8ff;color:#7c3aed;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;">Interview Scheduled</span>
                              <span style="color:#94a3b8;font-size:11px;margin-left:8px;">→ You will be contacted</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:3px 0;">
                              <span style="background:#dcfce7;color:#16a34a;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;">Accepted</span>
                              <span style="color:#94a3b8;font-size:11px;margin-left:8px;">→ Offer letter issued</span>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                  <!-- Step 4 -->
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="width:32px;vertical-align:top;">
                        <div style="width:26px;height:26px;background-color:#1a3a5c;border-radius:50%;text-align:center;line-height:26px;color:#ffffff;font-size:12px;font-weight:bold;">4</div>
                      </td>
                      <td style="padding-left:12px;vertical-align:top;">
                        <p style="color:#1e293b;font-size:13px;font-weight:700;margin:0 0 3px;">Student Portal (Once Enrolled)</p>
                        <p style="color:#64748b;font-size:12px;margin:0;line-height:1.6;">
                          After acceptance, you will receive login credentials for the <strong>Student Portal</strong> where you can view documents, letters, and updates at <a href="${websiteUrl}" style="color:#1d4ed8;">${websiteUrl}</a>.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <!-- Track Now Button -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
              <tr>
                <td align="center">
                  <a href="${trackingUrl}" style="display:inline-block;background-color:#1a3a5c;color:#ffffff;font-size:14px;font-weight:bold;padding:14px 40px;border-radius:8px;text-decoration:none;letter-spacing:0.5px;">
                    Track My Application &rarr;
                  </a>
                </td>
              </tr>
            </table>

            <!-- Enquiry / Contact -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef9ec;border:1px solid #fde68a;border-radius:8px;margin:0 0 8px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="color:#92400e;font-size:13px;font-weight:700;margin:0 0 8px;">Need Help or Have Questions?</p>
                  <p style="color:#78350f;font-size:12px;line-height:1.7;margin:0;">
                    ✉ Email: <a href="mailto:admissions@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:600;">admissions@oxfordskillscenter.co.uk</a><br/>
                    📞 Phone: <a href="tel:+447782274482" style="color:#92400e;font-weight:600;">+44 7782 274482</a><br/>
                    🌐 Website: <a href="${websiteUrl}" style="color:#92400e;font-weight:600;">www.oxfordskillscenter.co.uk</a><br/>
                    📍 Address: 20 Bardwell Rd, Oxford OX2 6SR, United Kingdom
                  </p>
                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background-color:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="color:#94a3b8;font-size:11px;margin:0 0 4px;">© 2026 Oxford Skills Center of Technology LTD. All rights reserved.</p>
            <p style="color:#cbd5e1;font-size:10px;margin:0;">This is an automated confirmation. Please do not reply to this email.</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`

    const messageId = `app-confirm-${reference_number}-${Date.now()}`
    const subject = `Application Received — ${reference_number} | Oxford Skills Center of Technology`

    await sendEmail({
      to: email,
      subject,
      html: htmlContent,
      messageId,
      templateName: 'application_confirmation',
      metadata: { reference_number, applicant_name: applicantName, course_name: programme, submitted_at },
    }, supabase)

    return new Response(
      JSON.stringify({ success: true, message_id: messageId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error sending application confirmation:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
