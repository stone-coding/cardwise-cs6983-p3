import { signIn } from "@/auth";
import { safeCallbackUrl } from "@/lib/auth/route-protection";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const redirectTo = safeCallbackUrl(callbackUrl);
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-semibold">Sign in to CardWise</h1>
      <p className="mt-2 text-slate-600">
        Sign in to save your wallet of card products. We never ask for card numbers.
      </p>
      <form
        className="mt-6"
        action={async () => {
          "use server";
          await signIn("github", { redirectTo });
        }}
      >
        <button
          type="submit"
          className="w-full rounded bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
        >
          Sign in with GitHub
        </button>
      </form>
    </main>
  );
}
