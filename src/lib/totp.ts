import { generateSecret, generateURI, verifySync } from "otplib";
import QRCode from "qrcode";
import { randomBytes } from "crypto";
import { sha256 } from "./crypto";

const ISSUER = "Kratoss Vault";

export const newTotpSecret = () => generateSecret();

export async function totpQr(email: string, secret: string) {
  const uri = generateURI({ issuer: ISSUER, label: email, secret });
  return { uri, qrDataUrl: await QRCode.toDataURL(uri) };
}

export function verifyTotp(secret: string, token: string) {
  if (!/^\d{6}$/.test(token)) return false;
  return verifySync({ secret, token, epochTolerance: 30 }).valid;
}

/** Returns plain codes (show once) and their hashes (store). */
export function newBackupCodes(n = 8) {
  const plain = Array.from({ length: n }, () => randomBytes(5).toString("hex")); // 10 hex chars
  return { plain, hashes: plain.map(sha256) };
}
