import { config } from "./config";

export type FaceResult = { score: number; provider: string; passed: boolean };

/**
 * FACIAL VERIFICATION INTEGRATION POINT
 *
 * Flow: user uploads passport photo -> browser captures a live selfie via getUserMedia ->
 * both images are POSTed to /api/loans -> compareFaces() runs server-side -> result is
 * stored in FacialVerification. Loans with a FAILED match are rejected before creation.
 *
 * Providers (FACE_PROVIDER env):
 *  - "rekognition": AWS Rekognition CompareFaces (needs `npm i @aws-sdk/client-rekognition`
 *     and AWS_* env vars). Similarity is 0-100; we require >= FACE_MATCH_THRESHOLD.
 *  - "mock": DEV ONLY. Always passes with score 99 so the flow can be tested. Refused in production.
 *
 * NOTE: a selfie from getUserMedia proves a camera, not true liveness. For real anti-spoofing
 * add Rekognition Face Liveness or FaceIO and call it before compareFaces().
 */
export async function compareFaces(passport: Buffer, selfie: Buffer): Promise<FaceResult> {
  const provider = process.env.FACE_PROVIDER ?? "mock";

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

  // The mock approves everyone. In production it only runs if someone explicitly opts in (demo sites).
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_MOCK_FACE !== "true")
    throw new Error("Face matching is not configured. Set FACE_PROVIDER=rekognition (or ALLOW_MOCK_FACE=true for a demo only).");
  return { score: 99, provider: "mock", passed: true };
}
