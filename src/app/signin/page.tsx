import { signIn } from "@/auth";
import { isSignInProviderId, SIGN_IN_PROVIDERS, signInErrorMessage } from "@/lib/auth/providers";
import { safeCallbackUrl } from "@/lib/auth/route-protection";
import { GitHubIcon, GoogleIcon } from "./provider-icons";

const BUTTON_STYLES = {
  google: "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50",
  github: "bg-slate-900 text-white hover:bg-slate-700",
} as const;

const ICONS = { google: GoogleIcon, github: GitHubIcon } as const;

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  const redirectTo = safeCallbackUrl(callbackUrl);
  const errorMessage = signInErrorMessage(error);
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-semibold">Sign in to CardWise</h1>
      <p className="mt-2 text-slate-600">
        Sign in to save your wallet of card products. We never ask for card numbers.
      </p>
      {errorMessage && (
        <p
          role="alert"
          className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {errorMessage}
        </p>
      )}
      <div className="mt-6 space-y-3">
        {SIGN_IN_PROVIDERS.map(({ id, label }) => {
          const Icon = ICONS[id];
          return (
            <form
              key={id}
              action={async () => {
                "use server";
                if (!isSignInProviderId(id)) return;
                await signIn(id, { redirectTo });
              }}
            >
              <button
                type="submit"
                className={`flex w-full items-center justify-center gap-3 rounded px-4 py-2 font-medium ${BUTTON_STYLES[id]}`}
              >
                <Icon />
                {label}
              </button>
            </form>
          );
        })}
      </div>
    </main>
  );
}
