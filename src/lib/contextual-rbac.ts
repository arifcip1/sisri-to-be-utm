import { NextRequest } from "next/server";
import { verifyToken, TokenPayload } from "./auth";
import { prisma } from "./prisma";
import { apiError } from "./api-response";

export interface AuthenticatedUser extends TokenPayload {
  id: string; // Alias to userId for developer ergonomics
  token: string;
}

/**
 * Extract and verify bearer token from Authorization header or cookie
 */
export async function getAuthenticatedUser(
  req: NextRequest
): Promise<{ user: AuthenticatedUser | null; errorResponse?: ReturnType<typeof apiError> }> {
  let token: string | undefined;

  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7);
  } else {
    // Check cookie fallback
    token = req.cookies.get("sisri_token")?.value;
  }

  if (!token) {
    return {
      user: null,
      errorResponse: apiError({
        errorCode: "TOKEN_EXPIRED_OR_INVALID",
        message: "Autentikasi dibutuhkan. Silakan login terlebih dahulu.",
        status: 401,
      }),
    };
  }

  const payload = verifyToken(token);
  if (!payload) {
    return {
      user: null,
      errorResponse: apiError({
        errorCode: "TOKEN_EXPIRED_OR_INVALID",
        message: "Sesi login Anda tidak valid atau telah kedaluwarsa. Silakan login kembali.",
        status: 401,
      }),
    };
  }

  return {
    user: {
      ...payload,
      id: payload.userId,
      token,
    },
  };
}

/**
 * Require user to have one of the specified global roles
 */
export async function requireRole(
  req: NextRequest,
  allowedRoles: string[]
): Promise<{ user: AuthenticatedUser | null; errorResponse?: ReturnType<typeof apiError> }> {
  const { user, errorResponse } = await getAuthenticatedUser(req);
  if (errorResponse || !user) {
    return { user: null, errorResponse };
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      user: null,
      errorResponse: apiError({
        errorCode: "ROLE_ACCESS_DENIED",
        message: `Akses ditolak. Peran Anda (${user.role}) tidak memiliki izin untuk fitur ini.`,
        status: 403,
      }),
    };
  }

  return { user };
}

/**
 * Contextual Role Checker for Lecturers on a specific Thesis Project
 */
export async function resolveLecturerContext(
  lecturerId: string,
  thesisProjectId: string
): Promise<{
  isSupervisor1: boolean;
  isSupervisor2: boolean;
  isKaprodi: boolean;
  canValidateTopic: boolean;
}> {
  const project = await prisma.thesisProject.findUnique({
    where: { id: thesisProjectId },
    select: { supervisor1Id: true, supervisor2Id: true },
  });

  const user = await prisma.user.findUnique({
    where: { id: lecturerId },
    select: { role: true },
  });

  const isSupervisor1 = project?.supervisor1Id === lecturerId;
  const isSupervisor2 = project?.supervisor2Id === lecturerId;
  const isKaprodi = user?.role === "KAPRODI";

  return {
    isSupervisor1,
    isSupervisor2,
    isKaprodi,
    canValidateTopic: isSupervisor1 || isSupervisor2 || isKaprodi,
  };
}

