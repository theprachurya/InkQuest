import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { ObjectId } from "mongodb";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;
  const { id: fileId } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let query: any = { userId, _id: fileId };
    try {
      if (ObjectId.isValid(fileId)) {
        query = { userId, $or: [{ _id: fileId }, { _id: new ObjectId(fileId) }] };
      }
    } catch (e) {}

    const sourceFile = await db.collection("sourceFiles").findOne(query);

    if (!sourceFile) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    return NextResponse.json({
      sourceFileId: sourceFile._id.toString(),
      status: sourceFile.extractionStatus,
      error: sourceFile.extractionError ?? null,
      progress: sourceFile.progress ?? null,
    });
  } catch (error: any) {
    console.error("Ingest Status GET Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
