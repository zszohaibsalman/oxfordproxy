import SEOHead from '@/components/shared/SEOHead';
import { Link } from 'react-router-dom';
import { ShieldCheck, QrCode, FileCheck2, UserCheck, Lock } from 'lucide-react';

const VerifyLandingPage = () => {
  return (
    <>
      <SEOHead
        title="Secure Verification System | Oxford Skills Center"
        description="Official Oxford Skills Center of Technology verification portal — instantly authenticate OSCT certificates, admission letters, CAS statements, fee slips and authorised recruitment agents using secure QR codes and OSCT-AGNT codes."
        path="/verify"
      />
      <main className="max-w-4xl mx-auto px-4 py-12 space-y-12">
        <header className="text-center space-y-4">
          <ShieldCheck className="mx-auto text-emerald-600" size={56} />
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900">
            Secure Verification System
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-base leading-relaxed">
            The official Oxford Skills Center of Technology Ltd (OSCT) verification portal. Authenticate
            any document, certificate or authorised agent issued under the OSCT brand in seconds — backed
            by tamper-proof QR codes and a verified registrar database.
          </p>
        </header>

        <section aria-labelledby="verify-options" className="space-y-4">
          <h2 id="verify-options" className="text-xl font-bold text-slate-900">What would you like to verify?</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Link to="/agents" className="block p-6 rounded-xl border bg-card hover:shadow-md transition">
              <UserCheck className="text-primary mb-3" size={28} />
              <h3 className="font-semibold text-lg">Verify an Agent Partner</h3>
              <p className="text-sm text-muted-foreground mt-2">
                Confirm any authorised OSCT recruitment agent using their official
                OSCT-AGNT code before paying fees or sharing personal documents.
              </p>
            </Link>
            <Link to="/" className="block p-6 rounded-xl border bg-card hover:shadow-md transition">
              <FileCheck2 className="text-primary mb-3" size={28} />
              <h3 className="font-semibold text-lg">Verify a Document</h3>
              <p className="text-sm text-muted-foreground mt-2">
                Scan the QR code on any OSCT admission letter, CAS statement, fee slip
                or graduation certificate to validate its authenticity instantly.
              </p>
            </Link>
          </div>
        </section>

        <section aria-labelledby="how-it-works" className="space-y-4">
          <h2 id="how-it-works" className="text-xl font-bold text-slate-900">How OSCT verification works</h2>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div className="p-5 rounded-xl border bg-card">
              <QrCode className="text-primary mb-2" size={22} />
              <h3 className="font-semibold mb-1">1. Scan or open the link</h3>
              <p className="text-muted-foreground">Every official OSCT document carries a unique QR code that resolves to a secure verification URL on this portal.</p>
            </div>
            <div className="p-5 rounded-xl border bg-card">
              <Lock className="text-primary mb-2" size={22} />
              <h3 className="font-semibold mb-1">2. Server-side validation</h3>
              <p className="text-muted-foreground">The portal cross-checks the document or agent code against OSCT's central registrar in real time — no client-side spoofing is possible.</p>
            </div>
            <div className="p-5 rounded-xl border bg-card">
              <ShieldCheck className="text-primary mb-2" size={22} />
              <h3 className="font-semibold mb-1">3. Get an instant verdict</h3>
              <p className="text-muted-foreground">You'll see the issuing officer, issue date, applicant name and a clear verified / not-verified status with a tamper warning where needed.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="why-verify" className="space-y-3">
          <h2 id="why-verify" className="text-xl font-bold text-slate-900">Why verification matters</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Document fraud and impersonation of education providers is a growing global problem.
            OSCT publishes this verification portal so that students, parents, employers, UK visa
            officials and partner institutions can confirm — at no cost — that any letter,
            certificate or agent claiming to represent Oxford Skills Center of Technology is genuine.
            If a document does not verify here, it was not issued by OSCT.
          </p>
        </section>
      </main>
    </>
  );
};

export default VerifyLandingPage;
