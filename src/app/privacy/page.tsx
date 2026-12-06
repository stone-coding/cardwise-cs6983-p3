import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy · CardWise" };

const REPO_URL = "https://github.com/stone-coding/cardwise-cs6983-p3";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6 text-slate-800">
      <h1 className="text-2xl font-semibold text-slate-900">Privacy Policy</h1>
      <p className="text-sm text-slate-600">Effective December 6, 2026</p>
      <p>
        CardWise is a student project built for Northeastern University&apos;s CS6983 course. It
        estimates which credit card product earns the most rewards for a purchase. This page
        describes exactly what the app stores and why.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">What we collect</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>
          <strong>Sign-in profile.</strong> When you sign in with Google or GitHub, we receive and
          store your name, email address, profile image URL and your account identifier at that
          provider. From Google we request only the <code>openid</code>, <code>email</code> and{" "}
          <code>profile</code> scopes.
        </li>
        <li>
          <strong>Sign-in records.</strong> Our authentication library stores the OAuth tokens the
          provider returns with your linked account. CardWise does not use them to call Google or
          GitHub on your behalf.
        </li>
        <li>
          <strong>Session.</strong> A session cookie keeps you signed in. The matching session
          record is stored in our database and expires automatically.
        </li>
        <li>
          <strong>Your wallet.</strong> The card <em>products</em> you add (for example, “Dining
          Plus”) and the data you enter into CardWise tools.
        </li>
      </ul>

      <h2 className="text-lg font-semibold text-slate-900">What we never collect</h2>
      <p>
        Card numbers, CVV codes, bank or financial-account credentials, Social Security numbers or
        credit scores. CardWise does not connect to banks and does not process payments.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">How we use it</h2>
      <p>
        Only to sign you in, keep your wallet and tools tied to your account, and show your
        estimates. We do not sell or share your data, show ads, or use analytics or tracking
        cookies.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Where it is stored</h2>
      <p>
        The app is hosted on Vercel, and its database is hosted by Neon (PostgreSQL) in the United
        States. These providers may keep standard technical logs, such as request times and IP
        addresses, to operate their services.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Retention and deletion</h2>
      <p>
        Your data is kept while your account exists. Deleting your account deletes your sessions,
        linked sign-in records and wallet. To request deletion or ask a question, contact the
        project maintainers through the{" "}
        <a href={REPO_URL} className="underline">
          CardWise repository
        </a>
        . You can also revoke CardWise&apos;s access at any time in your Google or GitHub account
        settings.
      </p>

      <h2 className="text-lg font-semibold text-slate-900">Changes</h2>
      <p>If this policy changes, we will update this page and its effective date.</p>
    </main>
  );
}
