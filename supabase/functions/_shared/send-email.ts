// Shared email sender — uses Zoho SMTP if credentials are available,
// otherwise falls back to enqueueing via the Lovable email queue.
import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@6'

interface EmailOptions {
  to: string
  subject: string
  html: string
  messageId?: string
  templateName?: string
  metadata?: Record<string, unknown>
}

export async function sendEmail(opts: EmailOptions, supabase: ReturnType<typeof createClient>): Promise<void> {
  const zohoHost = Deno.env.get('ZOHO_SMTP_HOST')
  const zohoUser = Deno.env.get('ZOHO_SMTP_USER')
  const zohoPass = Deno.env.get('ZOHO_SMTP_PASSWORD')

  const msgId = opts.messageId || `email-${Date.now()}`

  if (zohoHost && zohoUser && zohoPass) {
    // Send directly via Zoho SMTP
    const transporter = nodemailer.createTransport({
      host: zohoHost,
      port: 465,
      secure: true,
      auth: { user: zohoUser, pass: zohoPass },
    })

    await transporter.sendMail({
      from: `Oxford Skills Center <${zohoUser}>`,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
    })

    if (supabase && opts.templateName) {
      await supabase.from('email_send_log').insert({
        message_id: msgId,
        template_name: opts.templateName,
        recipient_email: opts.to,
        status: 'sent',
        metadata: opts.metadata || {},
      })
    }
  } else {
    // Fallback: enqueue via Lovable email queue
    await supabase.rpc('enqueue_email', {
      queue_name: 'transactional_emails',
      payload: {
        message_id: msgId,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        from: 'Oxford Skills Center <admissions@notify.oxfordskillscenter.co.uk>',
      },
    })

    if (opts.templateName) {
      await supabase.from('email_send_log').insert({
        message_id: msgId,
        template_name: opts.templateName,
        recipient_email: opts.to,
        status: 'pending',
        metadata: opts.metadata || {},
      })
    }
  }
}
