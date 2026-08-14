import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const ALLOWED_CONTENT_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  
  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        // Authenticate the user and check payload
        if (!userId) {
          throw new Error("Unauthorized");
        }
        
        let notebookId = "";
        let sizeBytes = 0;
        if (clientPayload) {
          const payload = JSON.parse(clientPayload) as { notebookId?: string; sizeBytes?: number };
          notebookId = payload.notebookId ?? "";
          sizeBytes = payload.sizeBytes ?? 0;
        }

        if (!notebookId) {
          throw new Error("notebookId is required in clientPayload");
        }
        
        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_FILE_SIZE_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId, notebookId, sizeBytes }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        // Run after the upload is completed
        if (!tokenPayload) throw new Error("No token payload");
        
        const { userId, notebookId, sizeBytes } = JSON.parse(tokenPayload) as { userId: string; notebookId: string; sizeBytes: number };
        const client = await clientPromise;
        const db = client.db();

        // Register the file in the database
        await db.collection("sourceFiles").insertOne({
          notebookId,
          userId,
          filename: blob.pathname,
          blobUrl: blob.url,
          fileType: blob.contentType,
          sizeBytes,
          extractionStatus: "pending",
          uploadedAt: new Date(),
        });
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error: any) {
    console.error("Vercel Blob Upload Error:", error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 } // The webhook will retry 5 times waiting for a 200
    );
  }
}
