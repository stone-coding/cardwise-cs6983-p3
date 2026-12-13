import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service · CardWise" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6 text-slate-800">
      <h1 className="text-2xl font-semibold text-slate-900">Terms of Service</h1>
      <p className="text-sm text-slate-600">Effective December 6, 2026</p>

      <h2 className="text-lg font-semibold text-slate-900">Educational project</h2>
      <p>
        CardWise is a student project built for Northeastern University&apos;s CS6983 course. It is
        provided free of charge, “as is”, with no warranty and no guarantee of availability. It may
        change or be taken down at any time.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Estimates, not advice</h2>
      <p>
        Reward figures are simplified estimates based on illustrative card data. They ignore
        spending caps, merchant classification, activation and other issuer terms. CardWise is not
        financial advice. Check the card issuer&apos;s terms before making decisions.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Your account</h2>
      <p>
        You sign in with your Google or GitHub account. Enter only card <em>product</em> names and
        amounts. Never enter card numbers, CVV codes, passwords or other financial credentials. Do
        not misuse the service or attempt to access other users&apos; data.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Privacy</h2>
      <p>
        Our{" "}
        <a href="/privacy" className="underline">
          Privacy Policy
        </a>{" "}
        explains what data CardWise stores and how to request deletion.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Limitation of liability</h2>
      <p>
        To the extent permitted by law, the project authors are not liable for any loss arising from
        use of CardWise or reliance on its estimates.
      </p>
    </main>
  );
}
