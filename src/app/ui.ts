/**
 * Shared form-control styling. The slate-500 border meets WCAG 1.4.11 (3:1 non-text contrast)
 * and slate-500 placeholders meet 4.5:1 on white; Tailwind's default placeholder does not.
 */
export const inputClass =
  "mt-1 block w-full rounded-md border border-slate-500 px-3 py-2 placeholder:text-slate-500";
