// DEMO ONLY (#15): deliberate lint violation so the CI `lint` job fails.
// This branch must never be merged.
export function ciFailureDemo(): number {
  const unusedValue = 42;
  return 1;
}
