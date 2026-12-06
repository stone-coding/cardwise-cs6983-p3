// FAKE SECRET (#16 demo only): not a real credential. It exists only to show
// that the gitleaks pre-commit hook and CI job block committed secrets.
// The value avoids the words "fake"/"demo" because gitleaks' generic-api-key
// rule ignores values containing them. This branch must never be merged.
const api_key = "cw_9f8Kq2LmZx7Rt4Vb1Nc6Hs3Pd0Wy5Ju";

export const gitleaksDemoKeyLength = api_key.length;
