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

    const { student_user_id, email, first_name, last_name, subject, message } = await req.json()

    if (!student_user_id || !email || !message) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: student_user_id, email, message' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const studentName = `${first_name || ''} ${last_name || ''}`.trim() || 'Student'
    const emailSubject = subject || 'Message from Oxford Skills Center'
    const messageId = `admin-msg-${student_user_id}-${Date.now()}`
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
        <tr>
          <td style="background-color:#1a3a5c;padding:36px 40px;text-align:center;">
            <h1 style="color:#ffffff;font-size:22px;margin:0 0 4px;letter-spacing:0.5px;">Oxford Skills Center of Technology</h1>
            <p style="color:#93c5fd;font-size:13px;margin:0;">Message from Admissions Team</p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#eff6ff;border-bottom:3px solid #3b82f6;padding:16px 40px;">
            <p style="color:#1d4ed8;font-size:15px;font-weight:bold;margin:0;">📬 ${emailSubject}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 40px;">
            <h2 style="color:#1e293b;font-size:18px;margin:0 0 16px;">Dear ${studentName},</h2>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #1a3a5c;border-radius:8px;margin:0 0 28px;">
              <tr>
                <td style="padding:20px 24px;">
                  <p style="color:#334155;font-size:14px;line-height:1.8;margin:0;white-space:pre-wrap;">${message.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
                </td>
              </tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
              <tr>
                <td align="center">
                  <a href="${portalUrl}" style="display:inline-block;background-color:#1a3a5c;color:#ffffff;font-size:14px;font-weight:bold;padding:14px 40px;border-radius:8px;text-decoration:none;">
                    Visit My Student Portal &rarr;
                  </a>
                </td>
              </tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef9ec;border:1px solid #fde68a;border-radius:8px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="color:#92400e;font-size:13px;font-weight:700;margin:0 0 8px;">Need Help?</p>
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
        <tr>
          <td style="background-color:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="color:#94a3b8;font-size:11px;margin:0 0 4px;">© 2026 Oxford Skills Center of Technology LTD. All rights reserved.</p>
            <p style="color:#cbd5e1;font-size:10px;margin:0;">20 Bardwell Rd, Oxford OX2 6SR, UK</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

    // Save message to database
    const { error: insertError } = await supabase.from('admin_student_messages').insert({
      student_user_id,
      subject: emailSubject,
      message,
      message_id: messageId,
      email_status: 'pending',
    })

    if (insertError) {
      console.error('Failed to save message:', insertError)
      return new Response(
        JSON.stringify({ error: 'Failed to save message' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Send email (Zoho if configured, otherwise Lovable queue)
    await sendEmail({
      to: email,
      subject: emailSubject,
      html: htmlContent,
      messageId,
      templateName: 'admin_direct_message',
      metadata: { student_user_id, subject: emailSubject },
    }, supabase)

    // Update status to sent/queued
    await supabase
      .from('admin_student_messages')
      .update({ email_status: 'queued' })
      .eq('message_id', messageId)

    return new Response(
      JSON.stringify({ success: true, message_id: messageId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error sending admin message:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
