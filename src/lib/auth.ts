import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "sisri_utm_secret_key_2026_super_secure_kelompok_8";

export interface TokenPayload {
  userId: string;
  identityNumber: string;
  fullName: string;
  email: string;
  role: "MAHASISWA" | "DOSEN" | "KAPRODI" | "KAJUR" | "ADMIN_PRODI";
  researchFieldId?: string | null;
}

/**
 * Hash password with bcrypt (VibeSec principle)
 */
export async function hashPassword(plainText: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plainText, salt);
}

/**
 * Compare plain text password with hashed password
 */
export async function comparePassword(plainText: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainText, hash);
}

/**
 * Sign JWT token
 */
export function signToken(payload: TokenPayload, expiresIn: string = "7d"): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn } as jwt.SignOptions);
}

/**
 * Verify and decode JWT token
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

