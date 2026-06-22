import { createClient } from 'npm:@supabase/supabase-js@2'
import { sendEmail } from '../_shared/send-email.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

const STATUS_INFO: Record<string, { label: string; emoji: string; color: string; description: string; action: string }> = {
  'application received': {
    label: 'Application Received',
    emoji: '📋',
    color: '#3b82f6',
    description: 'We have received your application and it is now in our admissions queue. Our team will begin reviewing your documents shortly.',
    action: 'No action is required from you at this stage. We will be in touch soon.',
  },
  'under review': {
    label: 'Under Review',
    emoji: '🔍',
    color: '#f59e0b',
    description: 'Your application is currently being reviewed by our admissions team. We are assessing your qualifications and documents.',
    action: 'Please ensure all your documents are complete and accurate. You may be contacted if additional information is required.',
  },
  'under analysis': {
    label: 'Under Analysis',
    emoji: '📊',
    color: '#f97316',
    description: 'Your application is undergoing a detailed analysis by our senior admissions team. This is a positive step forward.',
    action: 'No action is required at this time. We will update you when the analysis is complete.',
  },
  'conditional letter issued': {
    label: 'Conditional Offer Letter Issued',
    emoji: '🎉',
    color: '#8b5cf6',
    description: 'Congratulations! We are pleased to offer you a conditional place at Oxford Skills Center of Technology. A Conditional Offer Letter has been generated for your application.',
    action: 'Please log in to your student portal to view and download your Conditional Offer Letter. Review the conditions carefully and contact us if you have any questions.',
  },
  'fee slip issued': {
    label: 'Fee Slip Issued',
    emoji: '💳',
    color: '#06b6d4',
    description: 'A Fee Slip has been issued for your application. This outlines the fees due and payment instructions to secure your place.',
    action: 'Please log in to your student portal to view your Fee Slip and make the required payment by the deadline stated in the document.',
  },
  'unconditional issued': {
    label: 'Unconditional Offer Issued',
    emoji: '🏆',
    color: '#10b981',
    description: 'Congratulations! All conditions have been met and we are delighted to offer you an unconditional place at Oxford Skills Center of Technology.',
    action: 'Please log in to your student portal to download your Unconditional Offer Letter. This is your confirmation of a firm place on your chosen programme.',
  },
  'cas statement issued': {
    label: 'CAS Statement Issued',
    emoji: '✈️',
    color: '#14b8a6',
    description: 'Your Confirmation of Acceptance for Studies (CAS) Statement has been issued. This document is required for your UK Student Visa application.',
    action: 'Please log in to your student portal to download your CAS Statement. Use the CAS number to apply for your UK Student Visa through the UKVI website.',
  },
  'under scrutiny': {
    label: 'Under Scrutiny',
    emoji: '📌',
    color: '#eab308',
    description: 'Your application is currently under additional scrutiny as part of our compliance and verification process. This is a standard procedure.',
    action: 'You may be contacted by our team to provide additional documentation or clarification. Please respond promptly to any requests.',
  },
  'ready to fly': {
    label: 'Ready to Fly!',
    emoji: '🚀',
    color: '#22c55e',
    description: 'Excellent news! Your application is fully complete and you are cleared for enrolment. All documents and requirements have been verified.',
    action: 'Please prepare for your arrival. Visit your student portal for information on orientation, accommodation, and your first steps at OSCT.',
  },
  'rejected': {
    label: 'Application Unsuccessful',
    emoji: '📩',
    color: '#ef4444',
    description: 'We regret to inform you that your application has been unsuccessful at this time. This decision has been made after careful consideration of your application.',
    action: 'You are welcome to re-apply in a future intake or contact our admissions team to discuss alternative programmes that may be suitable for you.',
  },
}

const STATUS_PIPELINE = [
  'Application Received',
  'Under Review',
  'Under Analysis',
  'Conditional Letter Issued',
  'Fee Slip Issued',
  'Unconditional Issued',
  'CAS Statement Issued',
  'Under Scrutiny',
  'Ready to Fly',
]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { email, first_name, last_name, reference_number, course_name, new_status } = await req.json()

    if (!email || !reference_number || !new_status) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: email, reference_number, new_status' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const applicantName = `${first_name || ''} ${last_name || ''}`.trim() || 'Student'
    const programme = course_name || 'your selected programme'
    const statusKey = new_status.toLowerCase()
    const info = STATUS_INFO[statusKey] || {
      label: new_status,
      emoji: '📬',
      color: '#64748b',
      description: `Your application status has been updated to: ${new_status}.`,
      action: 'Please log in to your student portal for more details.',
    }

    // Calculate pipeline progress
    const pipelineIndex = STATUS_PIPELINE.findIndex(s => s.toLowerCase() === statusKey)
    const progress = pipelineIndex >= 0 ? Math.round(((pipelineIndex + 1) / STATUS_PIPELINE.length) * 100) : 0
    const progressColor = statusKey === 'rejected' ? '#ef4444' : info.color

    const websiteUrl = 'https://www.oxfordskillscenter.co.uk'
    const portalUrl = `${websiteUrl}/dashboard`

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
            <p style="color:#93c5fd;font-size:13px;margin:0;">Application Status Update</p>
          </td>
        </tr>

        <!-- Status banner -->
        <tr>
          <td style="background-color:${info.color}18;border-bottom:3px solid ${info.color};padding:20px 40px;text-align:center;">
            <p style="font-size:28px;margin:0 0 6px;">${info.emoji}</p>
            <p style="color:${info.color};font-size:16px;font-weight:bold;margin:0;">${info.label}</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:36px 40px;">
            <h2 style="color:#1e293b;font-size:18px;margin:0 0 12px;">Dear ${applicantName},</h2>
            <p style="color:#475569;font-size:14px;line-height:1.7;margin:0 0 20px;">
              ${info.description}
            </p>

            <!-- Reference + Programme -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:0 0 24px;">
              <tr>
                <td style="padding:16px 20px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td width="50%" style="padding-right:8px;">
                        <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin:0 0 4px;font-weight:600;">Reference Number</p>
                        <p style="color:#1e293b;font-size:15px;font-weight:bold;margin:0;font-family:monospace;">${reference_number}</p>
                      </td>
                      <td width="50%" style="padding-left:8px;border-left:1px solid #e2e8f0;">
                        <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin:0 0 4px;font-weight:600;">Programme</p>
                        <p style="color:#1e293b;font-size:13px;font-weight:600;margin:0;">${programme}</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            ${pipelineIndex >= 0 ? `
            <!-- Progress bar -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
              <tr>
                <td>
                  <p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px;font-weight:600;">Application Progress</p>
                  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#e2e8f0;border-radius:99px;overflow:hidden;height:8px;">
                    <tr>
                      <td width="${progress}%" style="background-color:${progressColor};height:8px;border-radius:99px;"></td>
                    </tr>
                  </table>
                  <p style="color:${progressColor};font-size:11px;font-weight:bold;margin:6px 0 0;text-align:right;">Step ${pipelineIndex + 1} of ${STATUS_PIPELINE.length} — ${progress}% complete</p>
                </td>
              </tr>
            </table>
            ` : ''}

            <!-- Action box -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;margin:0 0 24px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="color:#1d4ed8;font-size:13px;font-weight:700;margin:0 0 6px;">What to do next</p>
                  <p style="color:#1e40af;font-size:13px;line-height:1.6;margin:0;">${info.action}</p>
                </td>
              </tr>
            </table>

            <!-- Portal Button -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
              <tr>
                <td align="center">
                  <a href="${portalUrl}" style="display:inline-block;background-color:#1a3a5c;color:#ffffff;font-size:14px;font-weight:bold;padding:14px 40px;border-radius:8px;text-decoration:none;letter-spacing:0.5px;">
                    View My Application Portal &rarr;
                  </a>
                </td>
              </tr>
            </table>

            <!-- Contact -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef9ec;border:1px solid #fde68a;border-radius:8px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="color:#92400e;font-size:13px;font-weight:700;margin:0 0 8px;">Need Help or Have Questions?</p>
                  <p style="color:#78350f;font-size:12px;line-height:1.7;margin:0;">
                    ✉ Email: <a href="mailto:admissions@oxfordskillscenter.co.uk" style="color:#92400e;font-weight:600;">admissions@oxfordskillscenter.co.uk</a><br/>
                    📞 Phone: <a href="tel:+447782274482" style="color:#92400e;font-weight:600;">+44 7782 274482</a><br/>
                    🌐 Website: <a href="${websiteUrl}" style="color:#92400e;font-weight:600;">www.oxfordskillscenter.co.uk</a>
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
            <p style="color:#cbd5e1;font-size:10px;margin:0;">20 Bardwell Rd, Oxford OX2 6SR, UK &nbsp;|&nbsp; This is an automated notification.</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`

    const messageId = `status-update-${reference_number}-${Date.now()}`
    const subject = statusKey === 'rejected'
      ? `Application Update — ${reference_number} | Oxford Skills Center of Technology`
      : `Status Update: ${info.label} — ${reference_number} | OSCT`

    await sendEmail({
      to: email,
      subject,
      html: htmlContent,
      messageId,
      templateName: 'status_notification',
      metadata: { reference_number, applicant_name: applicantName, course_name: programme, new_status },
    }, supabase)

    return new Response(
      JSON.stringify({ success: true, message_id: messageId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error sending status notification:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
