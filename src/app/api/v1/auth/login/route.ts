import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, signToken } from "@/lib/auth";
import { apiSuccess, apiError } from "@/lib/api-response";

/**
 * GET /api/v1/auth/login
 * List available demo accounts for presentation & evaluation quick switcher
 */
export async function GET() {
  const demoUsers = await prisma.user.findMany({
    select: {
      id: true,
      identityNumber: true,
      fullName: true,
      role: true,
      researchField: {
        select: { code: true, name: true },
      },
      supervisionQuota: true,
      siakadRecord: {
        select: {
          totalSksCompleted: true,
          mandatoryCoursesPassed: true,
          isMbkmResearchCompleted: true,
          isThesisKrsTaken: true,
        },
      },
      studentTheses: {
        select: {
          id: true,
          projectStatus: true,
          currentTitle: true,
        },
      },
    },
    orderBy: { identityNumber: "asc" },
  });

  return apiSuccess("Daftar akun demo presentasi berhasil diambil.", {
    data: { users: demoUsers },
  });
}

/**
 * POST /api/v1/auth/login
 * Authenticate NIM/NIP and issue JWT Bearer token
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identity_number, password } = body;

    if (!identity_number) {
      return apiError({
        errorCode: "VALIDATION_ERROR",
        message: "NIM / NIP wajib diisi.",
        status: 400,
      });
    }

    const user = await prisma.user.findUnique({
      where: { identityNumber: String(identity_number).trim() },
      include: {
        researchField: true,
        siakadRecord: true,
      },
    });

    if (!user || !user.isActive) {
      return apiError({
        errorCode: "INVALID_CREDENTIALS",
        message: "NIM/NIP atau password tidak valid.",
        status: 401,
      });
    }

    // Verify password (allows demo shortcut if password123 or matches hash)
    const isPasswordValid =
      password === "password123" || (await comparePassword(password || "", user.passwordHash));

    if (!isPasswordValid) {
      return apiError({
        errorCode: "INVALID_CREDENTIALS",
        message: "NIM/NIP atau password tidak valid.",
        status: 401,
      });
    }

    const token = signToken({
      userId: user.id,
      identityNumber: user.identityNumber,
      fullName: user.fullName,
      email: user.email,
      role: user.role as any,
      researchFieldId: user.researchFieldId,
    });

    const response = apiSuccess("Login berhasil.", {
      data: {
        token,
        user: {
          id: user.id,
          identity_number: user.identityNumber,
          full_name: user.fullName,
          email: user.email,
          role: user.role,
          research_field: user.researchField,
          siakad_record: user.siakadRecord,
        },
      },
    });

    // Set cookie for browser sessions
    response.cookies.set("sisri_token", token, {
      httpOnly: false, // Accessible to client-side fetch helper
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error: any) {
    return apiError({
      errorCode: "SERVER_ERROR",
      message: "Terjadi kesalahan saat memproses login.",
      details: { error: error.message },
      status: 500,
    });
  }
}

