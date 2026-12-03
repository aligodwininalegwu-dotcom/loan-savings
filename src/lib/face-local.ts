import path from "path";
import jpeg from "jpeg-js";
import { PNG } from "pngjs";

/**
 * Free, self-hosted face matching (open-source face-api models on TensorFlow.js WebAssembly).
 * Photos never leave this server. The distance between two face descriptors decides the match:
 * 0 = identical, and below the limit (default 0.55, the library's usual cut-off is 0.6) = same person.
 */
export type LocalResult = { passed: boolean; distance: number | null; reason?: string };

type Img = { data: Uint8Array; width: number; height: number }; // RGB
const MAX_SIDE = 1280;
const MAX_PIXELS = 40_000_000;

export function decodeImage(buf: Buffer): Img {
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    const d = jpeg.decode(buf, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 40, maxMemoryUsageInMB: 512 });
    return shrink(d.data, d.width, d.height, 3);
  }
  // PNG: check the declared size before decoding, so a tiny file can't expand into huge memory use.
  if (buf.readUInt32BE(16) * buf.readUInt32BE(20) > MAX_PIXELS) throw new Error("Image is too large");
  const p = PNG.sync.read(buf);
  return shrink(p.data, p.width, p.height, 4);
}

/** Area-averages down so the longer side is at most MAX_SIDE (never enlarges) and returns RGB. */
function shrink(src: Uint8Array, w: number, h: number, channels: number): Img {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const width = Math.max(1, Math.round(w * scale));
  const height = Math.max(1, Math.round(h * scale));
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    const y0 = Math.floor((y * h) / height);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * h) / height));
    for (let x = 0; x < width; x++) {
      const x0 = Math.floor((x * w) / width);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * w) / width));
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let sy = y0; sy < y1; sy++) for (let sx = x0; sx < x1; sx++) sum += src[(sy * w + sx) * channels + c];
        data[(y * width + x) * 3 + c] = sum / ((y1 - y0) * (x1 - x0));
      }
    }
  }
  return { data, width, height };
}

/** Rotates 90 degrees clockwise (phone photos are often saved sideways). */
export function rotate90({ data, width, height }: Img): Img {
  const out = new Uint8Array(data.length);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const to = (x * height + (height - 1 - y)) * 3;
      const from = (y * width + x) * 3;
      out[to] = data[from];
      out[to + 1] = data[from + 1];
      out[to + 2] = data[from + 2];
    }
  return { data: out, width: height, height: width };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Lib = { tf: any; faceapi: any };
let loading: Promise<Lib> | undefined;

function load(): Promise<Lib> {
  loading ??= (async () => {
    const modules = path.join(process.cwd(), "node_modules");
    const tf = await import("@tensorflow/tfjs");
    const wasm = await import("@tensorflow/tfjs-backend-wasm");
    const mod = await import("@vladmandic/face-api/dist/face-api.node-wasm.js");
    const faceapi = mod.default ?? mod;
    wasm.setWasmPaths(path.join(modules, "@tensorflow", "tfjs-backend-wasm", "dist") + path.sep);
    await tf.setBackend("wasm");
    await tf.ready();
    const models = path.join(modules, "@vladmandic", "face-api", "model");
    await Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromDisk(models),
      faceapi.nets.faceLandmark68Net.loadFromDisk(models),
      faceapi.nets.faceRecognitionNet.loadFromDisk(models),
    ]);
    return { tf, faceapi };
  })().catch((e) => {
    loading = undefined; // allow a retry on the next request
    throw e;
  });
  return loading;
}

type Point = { x: number; y: number };
type Face = {
  descriptor: Float32Array;
  detection: { score: number; box: { width: number; height: number } };
  landmarks: { getLeftEye(): Point[]; getRightEye(): Point[]; getMouth(): Point[] };
};

/** Faces in the image as it is, largest first. */
async function detect(img: Img): Promise<Face[]> {
  const { tf, faceapi } = await load();
  const tensor = tf.tensor3d(img.data, [img.height, img.width, 3], "int32");
  try {
    const faces: Face[] = await faceapi
      .detectAllFaces(tensor, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 }))
      .withFaceLandmarks()
      .withFaceDescriptors();
    return faces.filter((f) => f.detection.box.width >= 50).sort((a, b) => area(b) - area(a));
  } finally {
    tensor.dispose();
  }
}

const mean = (p: Point[]) => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length });

/** True when the eyes are roughly level and the mouth is below them. */
function upright(f: Face) {
  const l = mean(f.landmarks.getLeftEye());
  const r = mean(f.landmarks.getRightEye());
  return mean(f.landmarks.getMouth()).y > (l.y + r.y) / 2 && Math.abs(r.y - l.y) < Math.abs(r.x - l.x) * 0.6;
}

/**
 * Phone photos are often saved sideways. Looks at all four orientations and keeps the one where the
 * face is most confidently upright. This is decided from ONE photo alone, never by comparing it with
 * the other, because "keep the closest match" would give an impostor four tries.
 */
async function findFaces(img: Img): Promise<Face[]> {
  let current = img;
  let best: { faces: Face[]; rank: number } = { faces: [], rank: -1 };
  for (let turn = 0; turn < 4; turn++) {
    const faces = await detect(current);
    if (faces.length) {
      const rank = faces[0].detection.score + (upright(faces[0]) ? 1 : 0);
      if (rank > best.rank) best = { faces, rank };
      // A clearly upright face in the photo as uploaded needs no further turning.
      if (turn === 0 && upright(faces[0]) && faces[0].detection.score > 0.9) break;
    }
    current = rotate90(current);
  }
  return best.faces;
}

const area = (f: Face) => f.detection.box.width * f.detection.box.height;

export async function matchFaces(passport: Buffer, selfie: Buffer, maxDistance: number): Promise<LocalResult> {
  let a: Img, b: Img;
  try {
    a = decodeImage(passport);
    b = decodeImage(selfie);
  } catch {
    return { passed: false, distance: null, reason: "We couldn't read one of your photos. Please use a normal JPG or PNG." };
  }
  const inPassport = await findFaces(a);
  if (!inPassport.length)
    return { passed: false, distance: null, reason: "We couldn't see your face clearly in your passport photograph. Upload a close-up, front-facing one where your face fills a good part of the picture." };
  const inSelfie = await findFaces(b);
  if (!inSelfie.length)
    return { passed: false, distance: null, reason: "We couldn't see your face clearly in the selfie. Move closer, face the camera and retake it in good light." };
  // A second face of comparable size means someone else is in the picture.
  if (inSelfie.length > 1 && area(inSelfie[1]) > area(inSelfie[0]) * 0.25)
    return { passed: false, distance: null, reason: "More than one face is in your selfie. Retake it alone." };

  const { faceapi } = await load();
  const distance: number = faceapi.euclideanDistance(inPassport[0].descriptor, inSelfie[0].descriptor);
  const passed = distance <= maxDistance;
  return {
    passed,
    distance,
    reason: passed ? undefined : "Your selfie does not match your passport photograph. Retake it in good light.",
  };
}
