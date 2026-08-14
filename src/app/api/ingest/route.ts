import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";

import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const blobUrl = request.nextUrl.searchParams.get("url");
  if (!blobUrl) {
    return NextResponse.json({ error: "url is required" }, { status: 400 });
  }

  const client = await clientPromise;
  const sourceFile = await client.db().collection("sourceFiles").findOne({
    userId: session.user.id,
    blobUrl,
  });

  if (!sourceFile) {
    return NextResponse.json({ error: "Upload registration is still pending" }, { status: 404 });
  }

  return NextResponse.json({
    sourceFileId: sourceFile._id.toString(),
    status: sourceFile.extractionStatus,
  });
}

export async function POST() {
  return NextResponse.json(
    { error: "Direct file uploads were retired. Use the Vercel Blob client upload flow." },
    { status: 410 },
  );
}
