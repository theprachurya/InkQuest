import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { localDB } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id || session?.user?.email || "local_player";
  const { id } = await params;

  try {
    const sourceFile = await localDB.collection("sourceFiles").findOne({ _id: id });

    if (!sourceFile) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    return NextResponse.json({ status: sourceFile.extractionStatus, file: sourceFile });
  } catch (error: any) {
    console.error("Ingest Status GET Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
