const COMMIT_SHA = /^[0-9a-f]{40}$/;

/**
 * Public liveness check for the production smoke stage (#26). Returns only a status and the
 * deployed git commit (public in this open repository); anything that is not a commit SHA is
 * dropped so no other environment value can leak.
 */
export function GET(): Response {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA ?? "";
  return Response.json(
    { status: "ok", commit: COMMIT_SHA.test(sha) ? sha : null },
    { headers: { "cache-control": "no-store" } },
  );
}
