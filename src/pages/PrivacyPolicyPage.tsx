import SEOHead from '@/components/shared/SEOHead';
import { Shield, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Section = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section id={id} className="space-y-3 scroll-mt-24">
    <h2 className="text-lg font-bold text-foreground border-b border-border pb-2">{title}</h2>
    <div className="text-sm text-muted-foreground leading-relaxed space-y-3">{children}</div>
  </section>
);

const PrivacyPolicyPage = () => {
  const navigate = useNavigate();
  const lastUpdated = "23 April 2026";
  const sections = [
    { id: "who-we-are", label: "Who We Are" },
    { id: "data-we-collect", label: "Data We Collect" },
    { id: "how-we-use", label: "How We Use Your Data" },
    { id: "legal-basis", label: "Legal Basis" },
    { id: "data-sharing", label: "Data Sharing" },
    { id: "retention", label: "Data Retention" },
    { id: "your-rights", label: "Your Rights" },
    { id: "cookies", label: "Cookies" },
    { id: "security", label: "Security" },
    { id: "international", label: "International Transfers" },
    { id: "children", label: "Children's Privacy" },
    { id: "changes", label: "Changes to This Policy" },
    { id: "contact", label: "Contact & DPO" },
  ];

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 animate-fadeIn font-sans pb-16">
      <SEOHead
        title="Privacy Policy | Oxford Skills Center of Technology"
        description="Read the Privacy Policy of Oxford Skills Center of Technology LTD. Learn how we collect, use, and protect your personal data under UK GDPR and the Data Protection Act 2018."
        path="/privacy-policy"
      />

      {/* Header */}
      <div className="bg-slate-900 rounded-2xl p-8 mb-8 text-white">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-emerald-500/20 rounded-xl border border-emerald-500/30">
            <Shield size={22} className="text-emerald-400" />
          </div>
          <div>
            <p className="text-emerald-400 text-xs font-bold uppercase tracking-wider">Legal Document</p>
            <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
          </div>
        </div>
        <p className="text-slate-400 text-sm leading-relaxed">
          Oxford Skills Center of Technology LTD is committed to protecting your personal data in accordance with the UK General Data Protection Regulation (UK GDPR) and the Data Protection Act 2018.
        </p>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400 border-t border-slate-800 pt-4">
          <span><strong className="text-white">Last Updated:</strong> {lastUpdated}</span>
          <span><strong className="text-white">Company No.:</strong> 16784866</span>
          <span><strong className="text-white">Registered:</strong> England & Wales</span>
          <span><strong className="text-white">ICO Registration:</strong> Pending</span>
        </div>
      </div>

      <div className="flex gap-8">
        {/* Table of Contents (desktop sidebar) */}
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

          <Section id="who-we-are" title="1. Who We Are">
            <p>
              Oxford Skills Center of Technology LTD ("OSCT", "we", "us", "our") is the data controller responsible for your personal data. We are registered in England and Wales (Company No. 16784866) with our registered office at <strong>20 Bardwell Road, Oxford, OX2 6SR, United Kingdom</strong>.
            </p>
            <p>For all data protection enquiries, please contact us at <a href="mailto:help@oxfordskillscenter.co.uk" className="text-primary hover:underline">help@oxfordskillscenter.co.uk</a> or call <a href="tel:+447782274482" className="text-primary hover:underline">+44 7782 274482</a>.</p>
          </Section>

          <Section id="data-we-collect" title="2. Data We Collect">
            <p>We collect the following categories of personal data:</p>
            <div className="space-y-3">
              <div className="bg-muted/50 rounded-lg p-4 border border-border">
                <p className="font-semibold text-foreground text-xs mb-1">Identity & Contact Data</p>
                <p>Full name, date of birth, gender, nationality, passport/national ID number, email address, phone number, postal address, emergency contact details.</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 border border-border">
                <p className="font-semibold text-foreground text-xs mb-1">Academic & Professional Data</p>
                <p>Previous educational qualifications, transcripts, certificates, English language proficiency scores, CVs, personal statements, and references.</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 border border-border">
                <p className="font-semibold text-foreground text-xs mb-1">Financial Data</p>
                <p>Tuition fee payment records, payment method details (processed securely — we do not store full card numbers), fee balance information.</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 border border-border">
                <p className="font-semibold text-foreground text-xs mb-1">Technical & Usage Data</p>
                <p>IP address, browser type, device information, pages visited, session duration, login timestamps, and cookies (see Section 8).</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 border border-border">
                <p className="font-semibold text-foreground text-xs mb-1">Profile & Communications Data</p>
                <p>Profile picture (where uploaded), support messages, queries, announcements you've read, and correspondence with our staff.</p>
              </div>
            </div>
          </Section>

          <Section id="how-we-use" title="3. How We Use Your Data">
            <p>We use your personal data for the following purposes:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>Processing and managing your application for admission</li>
              <li>Enrolling you as a student and administering your programme</li>
              <li>Issuing offer letters, CAS statements, and fee slips</li>
              <li>Processing tuition fee payments and issuing receipts</li>
              <li>Tracking academic progress, attendance, and grades</li>
              <li>Providing student support and responding to queries</li>
              <li>Sending important institutional announcements and notices</li>
              <li>Complying with UK Home Office (UKVI) and immigration obligations</li>
              <li>Verifying the authenticity of issued documents via QR code</li>
              <li>Improving our website and portal functionality</li>
              <li>Complying with legal and regulatory obligations</li>
            </ul>
            <p>We will never sell your personal data to third parties or use it for unsolicited marketing without your consent.</p>
          </Section>

          <Section id="legal-basis" title="4. Legal Basis for Processing">
            <p>Under UK GDPR, we rely on the following legal bases:</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-muted">
                    <th className="text-left p-3 font-bold text-foreground border border-border">Purpose</th>
                    <th className="text-left p-3 font-bold text-foreground border border-border">Legal Basis</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Processing applications & enrolment", "Contract (Art. 6(1)(b))"],
                    ["Fee processing & financial records", "Contract & Legal Obligation"],
                    ["UKVI/Home Office reporting", "Legal Obligation (Art. 6(1)(c))"],
                    ["Academic records & transcripts", "Contract & Legitimate Interest"],
                    ["Sending institutional notices", "Contract (Art. 6(1)(b))"],
                    ["Website analytics & cookies", "Consent (Art. 6(1)(a))"],
                    ["Marketing communications", "Consent (Art. 6(1)(a))"],
                  ].map(([p, l], i) => (
                    <tr key={i} className="border border-border hover:bg-muted/30">
                      <td className="p-3 border border-border">{p}</td>
                      <td className="p-3 border border-border">{l}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="data-sharing" title="5. Data Sharing">
            <p>We may share your data with:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li><strong className="text-foreground">Supabase Inc.</strong> — our secure cloud database and authentication provider (data processed in the EU/EEA with Standard Contractual Clauses)</li>
              <li><strong className="text-foreground">UK Visas & Immigration (UKVI)</strong> — as required for CAS sponsorship obligations</li>
              <li><strong className="text-foreground">Authorised Recruitment Agents</strong> — agents who submitted your application, limited to your application status</li>
              <li><strong className="text-foreground">Payment Processors</strong> — for secure tuition fee transactions</li>
              <li><strong className="text-foreground">Accreditation Bodies</strong> — where required for programme validation</li>
              <li><strong className="text-foreground">Legal & Regulatory Authorities</strong> — when required by law</li>
            </ul>
            <p>We never share your data with third-party advertisers or data brokers.</p>
          </Section>

          <Section id="retention" title="6. Data Retention">
            <p>We retain your data for the following periods:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li><strong className="text-foreground">Unsuccessful applications:</strong> 12 months from decision</li>
              <li><strong className="text-foreground">Student academic records:</strong> 7 years after graduation</li>
              <li><strong className="text-foreground">Financial records:</strong> 7 years (HMRC requirement)</li>
              <li><strong className="text-foreground">CAS and immigration documents:</strong> As required by UKVI (typically 10 years)</li>
              <li><strong className="text-foreground">Support tickets and communications:</strong> 3 years</li>
              <li><strong className="text-foreground">Website usage data:</strong> 26 months</li>
            </ul>
          </Section>

          <Section id="your-rights" title="7. Your Rights Under UK GDPR">
            <p>You have the following rights regarding your personal data:</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { right: "Right of Access", desc: "Request a copy of all personal data we hold about you (Subject Access Request)." },
                { right: "Right to Rectification", desc: "Ask us to correct inaccurate or incomplete data." },
                { right: "Right to Erasure", desc: "Request deletion of your data where we have no lawful reason to retain it." },
                { right: "Right to Restriction", desc: "Ask us to stop processing your data in certain circumstances." },
                { right: "Right to Portability", desc: "Receive your data in a structured, machine-readable format." },
                { right: "Right to Object", desc: "Object to processing based on legitimate interest or for direct marketing." },
                { right: "Right to Withdraw Consent", desc: "Withdraw any consent given at any time, without affecting prior processing." },
                { right: "Right to Complain", desc: "Lodge a complaint with the ICO at ico.org.uk or call 0303 123 1113." },
              ].map(({ right, desc }) => (
                <div key={right} className="bg-muted/50 rounded-lg p-3 border border-border">
                  <p className="font-semibold text-foreground text-xs mb-1">{right}</p>
                  <p className="text-xs">{desc}</p>
                </div>
              ))}
            </div>
            <p>To exercise any of these rights, email <a href="mailto:help@oxfordskillscenter.co.uk" className="text-primary hover:underline">help@oxfordskillscenter.co.uk</a> with "Data Rights Request" in the subject line. We will respond within 30 days.</p>
          </Section>

          <Section id="cookies" title="8. Cookies">
            <p>Our website uses the following types of cookies:</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-muted">
                    <th className="text-left p-3 font-bold text-foreground border border-border">Cookie Type</th>
                    <th className="text-left p-3 font-bold text-foreground border border-border">Purpose</th>
                    <th className="text-left p-3 font-bold text-foreground border border-border">Consent Required</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Strictly Necessary", "Authentication session, sidebar state, security tokens", "No"],
                    ["Functional", "Remembering your preferences and settings", "Yes"],
                    ["Analytics", "Understanding how users navigate our site", "Yes"],
                  ].map(([type, purpose, consent], i) => (
                    <tr key={i} className="border border-border hover:bg-muted/30">
                      <td className="p-3 border border-border font-medium text-foreground">{type}</td>
                      <td className="p-3 border border-border">{purpose}</td>
                      <td className={`p-3 border border-border font-medium ${consent === 'No' ? 'text-emerald-600' : 'text-amber-600'}`}>{consent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>You can control cookies through your browser settings. Disabling strictly necessary cookies may affect site functionality.</p>
          </Section>

          <Section id="security" title="9. Security">
            <p>We implement appropriate technical and organisational measures to protect your personal data, including:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li>End-to-end encryption for data transmission (HTTPS/TLS)</li>
              <li>Row-level security (RLS) in our database — each user can only access their own data</li>
              <li>Secure authentication with hashed passwords (Supabase Auth)</li>
              <li>Access controls limiting staff access to data on a need-to-know basis</li>
              <li>Regular security reviews and vulnerability assessments</li>
            </ul>
            <p>In the event of a data breach affecting your rights and freedoms, we will notify you and the ICO within 72 hours as required by UK GDPR Article 33.</p>
          </Section>

          <Section id="international" title="10. International Data Transfers">
            <p>
              Your data is processed by Supabase Inc., whose infrastructure may be located in the EU/EEA. All international transfers are protected by Standard Contractual Clauses (SCCs) approved by the UK ICO, ensuring your data receives equivalent protection regardless of where it is processed.
            </p>
          </Section>

          <Section id="children" title="11. Children's Privacy">
            <p>
              Our services are intended for individuals aged 16 and over. We do not knowingly collect personal data from children under 16. If you believe a child has provided us with their data, please contact us immediately at <a href="mailto:help@oxfordskillscenter.co.uk" className="text-primary hover:underline">help@oxfordskillscenter.co.uk</a> and we will delete it promptly.
            </p>
          </Section>

          <Section id="changes" title="12. Changes to This Policy">
            <p>
              We may update this Privacy Policy from time to time to reflect changes in law, regulation, or our practices. We will notify registered students of any material changes via the portal announcement system and by email. The "Last Updated" date at the top of this page indicates when the most recent revision was made. Continued use of our services after any changes constitutes acceptance of the updated policy.
            </p>
          </Section>

          <Section id="contact" title="13. Contact & Data Protection Officer">
            <p>For any questions, requests, or concerns regarding this Privacy Policy or your personal data:</p>
            <div className="bg-muted/50 rounded-xl p-5 border border-border space-y-2">
              <p className="font-semibold text-foreground">Oxford Skills Center of Technology LTD</p>
              <p>Data Protection Enquiries</p>
              <p>20 Bardwell Road, Oxford, OX2 6SR, United Kingdom</p>
              <p>Email: <a href="mailto:help@oxfordskillscenter.co.uk" className="text-primary hover:underline">help@oxfordskillscenter.co.uk</a></p>
              <p>Phone: <a href="tel:+447782274482" className="text-primary hover:underline">+44 7782 274482</a></p>
            </div>
            <p className="text-xs">
              If you are not satisfied with our response, you have the right to complain to the <strong className="text-foreground">Information Commissioner's Office (ICO)</strong>:{' '}
              <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">ico.org.uk</a> | 0303 123 1113 | Wycliffe House, Water Lane, Wilmslow, SK9 5AF.
            </p>
          </Section>

          <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">Have a question about your data?</p>
            <p className="text-xs text-muted-foreground">Our team is here to help with any privacy concerns.</p>
            <div className="flex justify-center gap-3 pt-1">
              <button onClick={() => navigate('/support')} className="px-4 py-1.5 bg-primary text-primary-foreground text-xs font-bold rounded-lg hover:bg-primary/90 transition-colors">Contact Support</button>
              <button onClick={() => navigate('/terms')} className="px-4 py-1.5 bg-muted text-foreground text-xs font-bold rounded-lg hover:bg-muted/80 transition-colors">Terms of Service</button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
