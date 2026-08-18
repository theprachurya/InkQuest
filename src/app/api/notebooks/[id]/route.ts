import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { ObjectId } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;
  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();
    
    // Support either ObjectId or string ID
    let query: any = { userId, _id: id };
    try {
      if (ObjectId.isValid(id)) {
        query = { userId, $or: [{ _id: id }, { _id: new ObjectId(id) }] };
      }
    } catch (e) {}

    const notebook = await db.collection("notebooks").findOne(query);

    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    return NextResponse.json({ notebook });
  } catch (err: any) {
    console.error("Fetch notebook error:", err);
    return NextResponse.json({ error: "Failed to fetch notebook" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;
  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();
    
    let query: any = { userId, _id: id };
    try {
      if (ObjectId.isValid(id)) {
        query = { userId, $or: [{ _id: id }, { _id: new ObjectId(id) }] };
      }
    } catch (e) {}

    const result = await db.collection("notebooks").deleteOne(query);

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Notebook not found or not authorized" }, { status: 404 });
    }

    // Cascade delete associated QA messages
    await db.collection("qaMessages").deleteMany({ notebookId: id });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Delete notebook error:", err);
    return NextResponse.json({ error: "Failed to delete notebook" }, { status: 500 });
  }
}
