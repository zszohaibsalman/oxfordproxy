import SEOHead from '@/components/shared/SEOHead';
import { FileText, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Section = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section id={id} className="space-y-3 scroll-mt-24">
    <h2 className="text-lg font-bold text-foreground border-b border-border pb-2">{title}</h2>
    <div className="text-sm text-muted-foreground leading-relaxed space-y-3">{children}</div>
  </section>
);

const TermsOfServicePage = () => {
  const navigate = useNavigate();
  const lastUpdated = "23 April 2026";

  const sections = [
    { id: "acceptance", label: "Acceptance of Terms" },
    { id: "services", label: "Our Services" },
    { id: "accounts", label: "User Accounts" },
    { id: "applications", label: "Applications & Admissions" },
    { id: "fees", label: "Fees & Payments" },
    { id: "refunds", label: "Refund Policy" },
    { id: "conduct", label: "Acceptable Use" },
    { id: "ip", label: "Intellectual Property" },
    { id: "agents", label: "Agent Partners" },
    { id: "documents", label: "Issued Documents" },
    { id: "disclaimers", label: "Disclaimers" },
    { id: "liability", label: "Limitation of Liability" },
    { id: "governing", label: "Governing Law" },
    { id: "changes", label: "Changes to Terms" },
    { id: "contact", label: "Contact Us" },
  ];

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 animate-fadeIn font-sans pb-16">
      <SEOHead
        title="Terms of Service | Oxford Skills Center of Technology"
        description="Read the Terms of Service for Oxford Skills Center of Technology LTD. Understand the conditions governing use of our website, student portal, admissions process, and online services."
        path="/terms"
      />

      {/* Header */}
      <div className="bg-slate-900 rounded-2xl p-8 mb-8 text-white">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-blue-500/20 rounded-xl border border-blue-500/30">
            <FileText size={22} className="text-blue-400" />
          </div>
          <div>
            <p className="text-blue-400 text-xs font-bold uppercase tracking-wider">Legal Document</p>
            <h1 className="text-2xl font-bold tracking-tight">Terms of Service</h1>
          </div>
        </div>
        <p className="text-slate-400 text-sm leading-relaxed">
          Please read these Terms of Service carefully before using the Oxford Skills Center of Technology website, student portal, or any associated services. By accessing or using our services, you agree to be bound by these terms.
        </p>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400 border-t border-slate-800 pt-4">
          <span><strong className="text-white">Last Updated:</strong> {lastUpdated}</span>
          <span><strong className="text-white">Company No.:</strong> 16784866</span>
          <span><strong className="text-white">Registered:</strong> England & Wales</span>
          <span><strong className="text-white">Governing Law:</strong> England & Wales</span>
        </div>
      </div>

      <div className="flex gap-8">
        {/* Table of Contents */}
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-24 bg-card border border-border rounded-xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">Contents</p>
            <nav className="space-y-1">
              {sections.map((s, i) => (
                <a key={s.id} href={`#${s.id}`} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors py-0.5">
                  <ChevronRight size={10} className="shrink-0" />
                  <span>{i + 1}. {s.label}</span>
                </a>
              ))}
            </nav>
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1 space-y-10">

          <Section id="acceptance" title="1. Acceptance of Terms">
            <p>
              These Terms of Service ("Terms") constitute a legally binding agreement between you and Oxford Skills Center of Technology LTD ("OSCT", "we", "us", "our"), a company registered in England and Wales (Company No. 16784866) with a registered office at 20 Bardwell Road, Oxford, OX2 6SR, United Kingdom.
            </p>
            <p>
              By accessing our website at <strong>www.oxfordskillscenter.co.uk</strong>, creating an account, submitting an application, or using any of our services, you confirm that you have read, understood, and agree to be bound by these Terms and our <button onClick={() => {}} className="text-primary hover:underline">Privacy Policy</button>. If you do not agree, please discontinue use of our services immediately.
            </p>
            <p>You must be at least 16 years old to use our services. If you are under 18, a parent or guardian must review and accept these Terms on your behalf.</p>
          </Section>

          <Section id="services" title="2. Our Services">
            <p>Oxford Skills Center of Technology LTD provides:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>A public-facing website with information about programmes, admissions, and campus life</li>
              <li>An online application portal for prospective students</li>
              <li>A student portal for enrolled students (dashboard, academic records, fee management)</li>
              <li>An agent partner portal for authorised recruitment agents</li>
              <li>Online transaction services (payments, library, LMS, document requests)</li>
              <li>Document generation and QR-code verification services for issued letters</li>
            </ul>
            <p>We reserve the right to modify, suspend, or discontinue any part of our services at any time with reasonable notice.</p>
          </Section>

          <Section id="accounts" title="3. User Accounts">
            <p>When creating an account on our portal, you agree to:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>Provide accurate, truthful, and complete information at registration and throughout your enrolment</li>
              <li>Maintain the confidentiality of your password and not share your login credentials</li>
              <li>Notify us immediately if you suspect unauthorised access to your account</li>
              <li>Keep your profile and contact information up to date</li>
              <li>Accept responsibility for all activity that occurs under your account</li>
            </ul>
            <p>
              We reserve the right to suspend or terminate accounts where we have reason to believe the information provided is false, where there has been a breach of these Terms, or where an account has been dormant for an extended period.
            </p>
          </Section>

          <Section id="applications" title="4. Applications & Admissions">
            <p>By submitting an application to OSCT, you confirm that:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>All information and documents submitted are genuine, accurate, and your own</li>
              <li>Any educational qualifications or certificates uploaded are authentic and verifiable</li>
              <li>You have not misrepresented your identity, qualifications, or circumstances</li>
              <li>You understand that submitting false or fraudulent documents is a criminal offence and will result in immediate rejection or termination of enrolment</li>
              <li>Submission of an application does not guarantee an offer of a place</li>
            </ul>
            <p>
              OSCT reserves the right to withdraw any offer or terminate enrolment at any stage if it is discovered that fraudulent information was provided. All applications are subject to satisfactory verification of documents.
            </p>
          </Section>

          <Section id="fees" title="5. Fees & Payments">
            <p>
              Tuition fees are stated in British Pounds Sterling (GBP) and are set out in the official fee schedule published on our <button onClick={() => {}} className="text-primary hover:underline">Fees & Scholarships page</button>. Fees are subject to change annually and confirmed in your offer letter.
            </p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>Fees must be paid by the deadlines stated in your offer letter or fee slip</li>
              <li>Late payment may result in suspension of access to the student portal and services</li>
              <li>All payments are processed securely and receipts are available in your dashboard</li>
              <li>OSCT is not responsible for any bank charges or currency conversion fees incurred</li>
              <li>Scholarships and fee waivers are at the sole discretion of OSCT and are subject to ongoing academic performance</li>
            </ul>
          </Section>

          <Section id="refunds" title="6. Refund Policy">
            <p>Our refund policy is governed by the separate Refund Policy document. In summary:</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-muted">
                    <th className="text-left p-3 font-bold text-foreground border border-border">Timing of Withdrawal</th>
                    <th className="text-left p-3 font-bold text-foreground border border-border">Refund Entitlement</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Before offer letter issued", "Full refund of any deposit paid"],
                    ["After offer, before course starts", "50% refund (subject to conditions)"],
                    ["Within first 14 days of course", "25% refund"],
                    ["After 14 days of course commencement", "No refund"],
                    ["Visa refusal (with evidence)", "Full refund minus £250 admin fee"],
                  ].map(([t, r], i) => (
                    <tr key={i} className="border border-border hover:bg-muted/30">
                      <td className="p-3 border border-border">{t}</td>
                      <td className="p-3 border border-border">{r}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>Refund requests must be submitted in writing to <a href="mailto:help@oxfordskillscenter.co.uk" className="text-primary hover:underline">help@oxfordskillscenter.co.uk</a> with supporting documentation.</p>
          </Section>

          <Section id="conduct" title="7. Acceptable Use">
            <p>You agree not to use our website or portal to:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>Submit false, fraudulent, or misleading information of any kind</li>
              <li>Impersonate another person or misrepresent your identity or affiliation</li>
              <li>Attempt to gain unauthorised access to other accounts, systems, or data</li>
              <li>Upload malware, viruses, or any harmful code</li>
              <li>Conduct scraping, crawling, or automated access of our systems</li>
              <li>Use our services for any unlawful or prohibited purpose</li>
              <li>Harass, abuse, or threaten our staff or other users</li>
              <li>Reproduce, distribute, or modify our content without prior written permission</li>
            </ul>
            <p>Violations of this section may result in immediate account suspension and referral to the appropriate authorities.</p>
          </Section>

          <Section id="ip" title="8. Intellectual Property">
            <p>
              All content on the Oxford Skills Center of Technology website and portal — including text, graphics, logos, programme descriptions, course materials, letter templates, and software — is the intellectual property of OSCT or its licensors and is protected by UK and international copyright law.
            </p>
            <p>You may not reproduce, distribute, publish, or create derivative works from our content without prior written consent from OSCT, except for personal, non-commercial use directly related to your studies.</p>
            <p>
              The OSCT name, logo, and all related marks are trademarks of Oxford Skills Center of Technology LTD. Unauthorised use of our branding is strictly prohibited.
            </p>
          </Section>

          <Section id="agents" title="9. Agent Partners">
            <p>Authorised recruitment agents ("Agents") are subject to additional terms set out in the Agent Partnership Agreement. By submitting student applications through the agent portal, agents confirm that:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>They have the student's written consent to submit their data and application</li>
              <li>All information submitted on behalf of the student is accurate to the best of their knowledge</li>
              <li>They are complying with all applicable laws in their jurisdiction regarding student recruitment</li>
              <li>They understand that OSCT reserves the right to reject any application and revoke agent status</li>
            </ul>
          </Section>

          <Section id="documents" title="10. Issued Documents">
            <p>
              Letters, certificates, and documents issued by OSCT (including Conditional Offer Letters, Unconditional Offer Letters, CAS Statements, and Fee Slips) are official documents protected by digital security measures including QR verification codes. You agree:
            </p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>Not to alter, forge, or tamper with any issued document</li>
              <li>Not to use documents for any purpose other than those they were issued for</li>
              <li>That document verification by third parties (e.g., UKVI, embassies) is supported via our public verification page at <strong>/verify/[id]</strong></li>
              <li>That fraudulent use of issued documents is a criminal offence under the Fraud Act 2006</li>
            </ul>
          </Section>

          <Section id="disclaimers" title="11. Disclaimers">
            <p>
              Our website and portal are provided on an "as is" and "as available" basis. While we strive to maintain accuracy and uptime, we make no warranties regarding:
            </p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>The uninterrupted or error-free operation of our services</li>
              <li>The accuracy of third-party information displayed on our site</li>
              <li>The availability of specific programmes (subject to regulatory approval)</li>
            </ul>
            <p>
              External links on our site are provided for convenience only. We are not responsible for the content or privacy practices of external websites.
            </p>
          </Section>

          <Section id="liability" title="12. Limitation of Liability">
            <p>
              To the fullest extent permitted by English law, OSCT shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of our services, including but not limited to loss of data, loss of revenue, or visa application delays.
            </p>
            <p>
              Our total liability to you in respect of any claim shall not exceed the total fees paid by you to OSCT in the 12 months preceding the claim. Nothing in these Terms excludes or limits our liability for death or personal injury caused by negligence, fraud, or any other liability that cannot be excluded by law.
            </p>
          </Section>

          <Section id="governing" title="13. Governing Law & Jurisdiction">
            <p>
              These Terms of Service and any dispute or claim arising out of or in connection with them (including non-contractual disputes or claims) shall be governed by and construed in accordance with the laws of England and Wales. Both parties submit to the exclusive jurisdiction of the courts of England and Wales.
            </p>
          </Section>

          <Section id="changes" title="14. Changes to These Terms">
            <p>
              We may update these Terms from time to time. We will notify enrolled students of material changes via the portal announcement system and by email at least 30 days before the changes take effect. Your continued use of our services after the effective date of any changes constitutes acceptance of the revised Terms.
            </p>
          </Section>

          <Section id="contact" title="15. Contact Us">
            <p>For any questions regarding these Terms of Service:</p>
            <div className="bg-muted/50 rounded-xl p-5 border border-border space-y-2">
              <p className="font-semibold text-foreground">Oxford Skills Center of Technology LTD</p>
              <p>Legal & Compliance</p>
              <p>20 Bardwell Road, Oxford, OX2 6SR, United Kingdom</p>
              <p>Email: <a href="mailto:help@oxfordskillscenter.co.uk" className="text-primary hover:underline">help@oxfordskillscenter.co.uk</a></p>
              <p>Phone: <a href="tel:+447782274482" className="text-primary hover:underline">+44 7782 274482</a></p>
            </div>
          </Section>

          <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">Have a question about these Terms?</p>
            <p className="text-xs text-muted-foreground">Our team is happy to clarify anything.</p>
            <div className="flex justify-center gap-3 pt-1">
              <button onClick={() => navigate('/support')} className="px-4 py-1.5 bg-primary text-primary-foreground text-xs font-bold rounded-lg hover:bg-primary/90 transition-colors">Contact Support</button>
              <button onClick={() => navigate('/privacy-policy')} className="px-4 py-1.5 bg-muted text-foreground text-xs font-bold rounded-lg hover:bg-muted/80 transition-colors">Privacy Policy</button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default TermsOfServicePage;
