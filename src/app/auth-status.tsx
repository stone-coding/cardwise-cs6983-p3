import Link from "next/link";
import { signOut } from "@/auth";
import { getOptionalUser } from "@/lib/auth/guards";

export async function AuthStatus() {
  const user = await getOptionalUser();
  if (!user) {
    return (
      <Link href="/signin" className="text-sm underline">
        Sign in
      </Link>
    );
  }
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
    >
      <span className="mr-3 text-sm text-slate-600">
        {user.role === "ADMIN" ? "Admin" : "Signed in"}
      </span>
      <button type="submit" className="text-sm underline">
        Sign out
      </button>
    </form>
  );
}
