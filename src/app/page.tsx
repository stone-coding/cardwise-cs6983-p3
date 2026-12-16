import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/guards";

const MODULES = [
  {
    href: "/optimizer",
    title: "Rewards Optimizer",
    description: "Best card in your wallet for a purchase",
  },
  {
    href: "/compare",
    title: "Card Comparison",
    description: "Compare two or three cards side by side",
  },
  {
    href: "/cpp",
    title: "Travel Points Calculator",
    description: "Cents per point on a redemption, compared with paying cash",
  },
  {
    href: "/tracker",
    title: "Welcome Bonus Tracker",
    description: "Progress toward each bonus spending target and deadline",
  },
  {
    href: "/annual-fee",
    title: "Annual Fee Analyzer",
    description: "Do a card's rewards and benefits cover its fee?",
  },
] as const;

const cardLinkClass =
  "block rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400";

export default async function Home() {
  const user = await getOptionalUser();
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">CardWise</h1>
      <p className="mt-2 text-slate-600">
        Pick the best card for a purchase, compare cards, value travel points, track welcome bonuses
        and check whether an annual fee pays off. All figures are illustrative estimates, not
        guaranteed rewards.
      </p>
      <nav className="mt-6" aria-label="Modules">
        <ul className="grid gap-3">
          {MODULES.map((module) => (
            <li key={module.href}>
              <Link className={cardLinkClass} href={module.href}>
                <span className="font-medium">{module.title}</span>
                <span className="block text-sm text-slate-600">{module.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <h2 className="mt-8 text-lg font-semibold">Your cards</h2>
      <Link className={`${cardLinkClass} mt-3`} href="/wallet">
        <span className="font-medium">Your wallet</span>
        <span className="block text-sm text-slate-600">
          Add or remove the card products you own. The optimizer uses these.
        </span>
      </Link>
      {user?.role === "ADMIN" && (
        <p className="mt-6 text-sm">
          <Link className="underline" href="/admin">
            Catalog admin
          </Link>{" "}
          <span className="text-slate-600">(admins only; enforced on the server)</span>
        </p>
      )}
      {!user && (
        <p className="mt-6 text-sm text-slate-600">
          <Link className="underline" href="/signin">
            Sign in
          </Link>{" "}
          to use the tools and save your wallet.
        </p>
      )}
    </main>
  );
}
