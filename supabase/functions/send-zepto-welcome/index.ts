// Sends a welcome email via Zoho ZeptoMail API.
// Called after a successful signup with { email, name? }.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface Payload {
  email: string
  name?: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const token = Deno.env.get('ZEPTOMAIL_TOKEN')
    const fromEmail = Deno.env.get('ZEPTOMAIL_FROM_EMAIL')
    if (!token || !fromEmail) {
      return new Response(
        JSON.stringify({ error: 'ZeptoMail credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const { email, name }: Payload = await req.json()
    if (!email) {
      return new Response(
        JSON.stringify({ error: 'Missing email' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const displayName = (name && name.trim()) || email.split('@')[0]

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1e293b;">
        <h1 style="color:#1a3a5c;font-size:22px;margin:0 0 12px;">Welcome, ${displayName}!</h1>
        <p style="font-size:15px;line-height:1.6;color:#475569;">
          Thanks for creating your account. We're excited to have you on board.
        </p>
        <p style="font-size:14px;color:#64748b;margin-top:24px;">
          If you didn't create this account, please ignore this email.
        </p>
      </div>
    `

    // ZeptoMail API: https://www.zoho.com/zeptomail/help/api/email-sending.html
    // Region-specific host: api.zeptomail.com (US/IN), api.zeptomail.eu (EU).
    const zeptoHost = Deno.env.get('ZEPTOMAIL_HOST') || 'api.zeptomail.com'

    const res = await fetch(`https://${zeptoHost}/v1.1/email`, {
      method: 'POST',
      headers: {
        'Authorization': token.startsWith('Zoho-enczapikey') ? token : `Zoho-enczapikey ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        from: { address: fromEmail, name: 'Welcome' },
        to: [{ email_address: { address: email, name: displayName } }],
        subject: `Welcome, ${displayName}!`,
        htmlbody: html,
      }),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      console.error('ZeptoMail error:', res.status, data)
      return new Response(
        JSON.stringify({ error: 'ZeptoMail send failed', details: data }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    return new Response(
      JSON.stringify({ success: true, data }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    console.error('send-zepto-welcome error:', err)
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
