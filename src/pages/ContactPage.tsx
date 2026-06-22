import SEOHead from '@/components/shared/SEOHead';
import { Building2, MapPin, Phone, Mail, Clock, Globe } from 'lucide-react';

const ContactPage = () => {
  return (
    <>
      <SEOHead
        title="Contact Us | Oxford Skills Center of Technology"
        description="Contact Oxford Skills Center of Technology Ltd — reach our global headquarters in Oxford, UK via telephone, email or post for admissions, agent partnerships and student support."
        path="/contact"
      />
      <main className="max-w-5xl mx-auto px-4 py-12 space-y-10">
        <header className="text-center space-y-3">
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground">
            Contact Oxford Skills Center of Technology
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto text-base leading-relaxed">
            Our dedicated admissions and support teams are ready to assist prospective students, authorised agents, alumni and institutional partners worldwide.
          </p>
        </header>

        <section className="grid md:grid-cols-2 gap-8">
          <div className="rounded-xl border bg-card p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary">
                <Building2 size={20} />
              </div>
              <h2 className="text-xl font-bold text-foreground">Global Headquarters</h2>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin size={18} className="text-primary/80 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-foreground">Oxford Skills Center of Technology Ltd</p>
                  <p className="text-muted-foreground">20 Bardwell Road</p>
                  <p className="text-muted-foreground">Oxford OX2 6SR</p>
                  <p className="text-muted-foreground">United Kingdom</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone size={18} className="text-primary/80 shrink-0" />
                <a
                  href="tel:+442345678901"
                  className="font-semibold text-foreground hover:text-primary transition-colors"
                >
                  +44 23 4567 8901
                </a>
              </div>

              <div className="flex items-center gap-3">
                <Mail size={18} className="text-primary/80 shrink-0" />
                <a
                  href="mailto:help@oxfordskillscenter.co.uk"
                  className="font-semibold text-foreground hover:text-primary transition-colors"
                >
                  help@oxfordskillscenter.co.uk
                </a>
              </div>

              <div className="flex items-start gap-3">
                <Clock size={18} className="text-primary/80 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-foreground">Office Hours</p>
                  <p className="text-muted-foreground">Monday — Friday: 09:00 — 17:00 GMT</p>
                  <p className="text-muted-foreground">Saturday: 10:00 — 14:00 GMT</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary">
                <Globe size={20} />
              </div>
              <h2 className="text-xl font-bold text-foreground">Online Enquiries</h2>
            </div>

            <div className="space-y-4 text-sm">
              <p className="text-muted-foreground leading-relaxed">
                For the fastest response, please email our central helpdesk with your full name, enquiry type and preferred contact method. We aim to respond within one working day.
              </p>

              <div className="pt-2 space-y-3">
                <a
                  href="mailto:help@oxfordskillscenter.co.uk"
                  className="inline-flex items-center gap-2 w-full justify-center px-6 py-3 text-sm font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <Mail size={16} />
                  Email Helpdesk
                </a>

                <a
                  href="tel:+442345678901"
                  className="inline-flex items-center gap-2 w-full justify-center px-6 py-3 text-sm font-bold rounded-lg border border-border text-foreground hover:bg-muted transition-colors"
                >
                  <Phone size={16} />
                  Call Helpline
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="text-center space-y-3 pt-4">
          <p className="text-xs text-muted-foreground">
            For agent partnership enquiries, please visit the{" "}
            <a href="/agents" className="underline hover:text-foreground transition-colors">Agents Portal</a>{" "}
            or email{" "}
            <a href="mailto:help@oxfordskillscenter.co.uk" className="underline hover:text-foreground transition-colors">
              help@oxfordskillscenter.co.uk
            </a>.
          </p>
        </section>
      </main>
    </>
  );
};

export default ContactPage;
