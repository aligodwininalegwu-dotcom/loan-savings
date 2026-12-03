import { config } from "./config";

export type FaceResult = { score: number; provider: string; passed: boolean; reason?: string };

/**
 * FACIAL VERIFICATION INTEGRATION POINT
 *
 * Flow: user uploads passport photo -> browser captures a live selfie via getUserMedia ->
 * both images are POSTed to /api/loans -> compareFaces() runs server-side -> result is
 * stored in FacialVerification. Loans with a FAILED match are rejected before creation.
 *
 * Providers (FACE_PROVIDER env):
 *  - "local" (default): free, self-hosted matching, see face-local.ts. score = (1 - distance) * 100.
 *  - "rekognition": AWS Rekognition CompareFaces (needs `npm i @aws-sdk/client-rekognition`
 *     and AWS_* env vars). Similarity is 0-100; we require >= FACE_MATCH_THRESHOLD.
 *  - "mock": DEVELOPMENT ONLY, always passes. In production it is ignored and "local" is used.
 *
 * NOTE: a selfie from getUserMedia proves a camera, not true liveness; a photo held up to the
 * camera can pass. Admins should still look at both pictures before approving a loan.
 */
export async function compareFaces(passport: Buffer, selfie: Buffer): Promise<FaceResult> {
  let provider = process.env.FACE_PROVIDER || "local";
  if (provider === "mock" && process.env.NODE_ENV === "production") provider = "local";

  if (provider === "mock") return { score: 99, provider, passed: true };

  if (provider === "rekognition") {
    // Loaded lazily so the SDK is only required when this provider is selected.
    const modName = "@aws-sdk/client-rekognition";
    const { RekognitionClient, CompareFacesCommand } = await import(/* webpackIgnore: true */ modName);
    const client = new RekognitionClient({ region: process.env.AWS_REGION });
    const out = await client.send(
      new CompareFacesCommand({ SourceImage: { Bytes: passport }, TargetImage: { Bytes: selfie }, SimilarityThreshold: 0 }),
    );
    const score: number = out.FaceMatches?.[0]?.Similarity ?? 0;
    return { score, provider, passed: score >= config.faceThreshold };
  }

  const { matchFaces } = await import("./face-local");
  const r = await matchFaces(passport, selfie, config.faceMaxDistance);
  return { score: r.distance === null ? 0 : Math.max(0, (1 - r.distance) * 100), provider: "local", passed: r.passed, reason: r.reason };
}
