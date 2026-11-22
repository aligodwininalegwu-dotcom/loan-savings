import argon2 from "argon2";
import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "At least 8 characters")
  .max(128)
  .regex(/[A-Z]/, "Add an uppercase letter")
  .regex(/[a-z]/, "Add a lowercase letter")
  .regex(/[0-9]/, "Add a number")
  .regex(/[^A-Za-z0-9]/, "Add a special character");

const opts = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const hashPassword = (p: string) => argon2.hash(p, opts);
export const verifyPassword = (hash: string, p: string) => argon2.verify(hash, p).catch(() => false);

// Used to keep login timing similar whether or not the email exists.
let dummy: string | undefined;
export async function dummyVerify(p: string) {
  dummy ??= await hashPassword("dummy-password-for-timing");
  await verifyPassword(dummy, p);
}
