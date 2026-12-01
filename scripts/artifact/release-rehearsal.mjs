import { verifyBundle } from "./integrity.mjs";
import { smokeRuntime } from "./runtime-smoke.mjs";

function localEnvironment() {
  const runtimeVariables = ["SystemRoot", "WINDIR", "TEMP", "TMP", "TMPDIR"];
  return Object.fromEntries(
    runtimeVariables
      .filter((key) => process.env[key] !== undefined)
      .map((key) => [key, process.env[key]]),
  );
}

async function verifyKit(kit, allowPreview) {
  const manifest = await verifyBundle(kit.directory, kit.sha, kit.digest, {
    allowPreview,
  });
  const { platform, arch, node } = manifest.target;
  if (
    platform !== process.platform ||
    arch !== process.arch ||
    node !== process.versions.node
  ) {
    throw new Error(
      "Kit platform, architecture or Node version differs from this host",
    );
  }
  console.log(
    JSON.stringify({
      phase: "verify",
      role: kit.role,
      sha: kit.sha,
      channel: manifest.channel,
    }),
  );
}

async function run() {
  const [
    candidateDir,
    candidateSha,
    candidateDigest,
    priorDir,
    priorSha,
    priorDigest,
    ...flags
  ] = process.argv.slice(2);
  if (
    !priorDigest ||
    flags.length > 1 ||
    flags.some((flag) => flag !== "--allow-preview")
  ) {
    throw new Error(
      "Usage: node scripts/artifact/release-rehearsal.mjs <candidate-dir> <candidate-sha> <candidate-manifest-sha256> <prior-dir> <prior-sha> <prior-manifest-sha256> [--allow-preview]",
    );
  }
  if (candidateSha === priorSha)
    throw new Error("Candidate and prior SHAs must differ");

  const candidate = {
    role: "candidate",
    directory: candidateDir,
    sha: candidateSha,
    digest: candidateDigest,
  };
  const prior = {
    role: "prior",
    directory: priorDir,
    sha: priorSha,
    digest: priorDigest,
  };
  const kits = [candidate, prior];
  for (const kit of kits)
    await verifyKit(kit, flags.includes("--allow-preview"));

  const env = localEnvironment();
  for (const kit of kits) {
    const checks = await smokeRuntime(kit.directory, { env });
    console.log(
      JSON.stringify({ phase: "smoke", role: kit.role, sha: kit.sha, checks }),
    );
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
