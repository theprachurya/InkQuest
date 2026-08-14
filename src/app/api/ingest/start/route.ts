import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    message: "Local file upload enabled. Use POST /api/ingest/upload directly with multipart form data.",
  });
}
