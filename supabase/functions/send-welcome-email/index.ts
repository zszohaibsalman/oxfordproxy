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

    const { email, first_name, last_name } = await req.json()

    if (!email) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: email' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const studentName = `${first_name || ''} ${last_name || ''}`.trim() || 'Student'
    const websiteUrl = 'https://www.oxfordskillscenter.co.uk'
    const loginUrl = `${websiteUrl}/auth`
    const msgId = `welcome-${email.replace(/[^a-z0-9]/gi, '-')}-${Date.now()}`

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
            <p style="color:#93c5fd;font-size:13px;margin:0;">Welcome to OSCT — Account Created</p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f0fdf4;border-bottom:3px solid #22c55e;padding:20px 40px;text-align:center;">
            <p style="font-size:32px;margin:0 0 6px;">🎉</p>
            <p style="color:#16a34a;font-size:17px;font-weight:bold;margin:0;">Your account has been created!</p>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 40px;">
            <h2 style="color:#1e293b;font-size:18px;margin:0 0 16px;">Dear ${studentName},</h2>
            <p style="color:#475569;font-size:14px;line-height:1.8;margin:0 0 20px;">
              Welcome to Oxford Skills Center of Technology! Your student account has been successfully created.
              You can now log in to your student portal to explore programmes, submit applications, and track your progress.
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:0 0 24px;">
              <tr>
                <td style="padding:20px 24px;">
                  <p style="color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px;font-weight:600;">Account Details</p>
                  <p style="color:#64748b;font-size:11px;margin:0;">Full Name</p>
                  <p style="color:#1e293b;font-size:14px;font-weight:600;margin:2px 0 12px;">${studentName}</p>
                  <p style="color:#64748b;font-size:11px;margin:0;">Email Address</p>
                  <p style="color:#1e293b;font-size:14px;font-weight:600;margin:2px 0 0;">${email}</p>
                </td>
              </tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;margin:0 0 24px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="color:#1d4ed8;font-size:13px;font-weight:700;margin:0 0 10px;">What to do next</p>
                  <p style="color:#1e40af;font-size:13px;margin:4px 0;"><span style="font-weight:bold;">1.</span> Log in using your email and password</p>
                  <p style="color:#1e40af;font-size:13px;margin:4px 0;"><span style="font-weight:bold;">2.</span> Complete your profile in the dashboard</p>
                  <p style="color:#1e40af;font-size:13px;margin:4px 0;"><span style="font-weight:bold;">3.</span> Browse and apply for your chosen programme</p>
                </td>
              </tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
              <tr>
                <td align="center">
                  <a href="${loginUrl}" style="display:inline-block;background-color:#1a3a5c;color:#ffffff;font-size:14px;font-weight:bold;padding:14px 40px;border-radius:8px;text-decoration:none;">
                    Log In to Student Portal &rarr;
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

    await sendEmail({
      to: email,
      subject: `Welcome to Oxford Skills Center of Technology, ${first_name || studentName}!`,
      html: htmlContent,
      messageId: msgId,
      templateName: 'welcome_email',
      metadata: { first_name, last_name },
    }, supabase)

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error sending welcome email:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
