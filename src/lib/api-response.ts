import { NextResponse } from "next/server";

export interface ApiResponseOptions<T = any> {
  data?: T;
  meta?: Record<string, any>;
  status?: number;
}

export interface ApiErrorOptions {
  errorCode: string;
  message: string;
  details?: Record<string, any>;
  status?: number;
}

export function apiSuccess<T = any>(
  message: string,
  { data, meta, status = 200 }: ApiResponseOptions<T> = {}
) {
  return NextResponse.json(
    {
      success: true,
      message,
      data: data ?? {},
      ...(meta ? { meta } : {}),
    },
    { status }
  );
}

export function apiError({
  errorCode,
  message,
  details,
  status = 400,
}: ApiErrorOptions) {
  return NextResponse.json(
    {
      success: false,
      error_code: errorCode,
      message,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

