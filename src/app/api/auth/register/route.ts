import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import clientPromise from "@/lib/db";
import { hashPassword } from "@/lib/passwords";

const registrationSchema = z.object({
  email: z.string().email().transform((value) => value.trim().toLowerCase()),
  password: z.string().min(12, "Use at least 12 characters for your password."),
  name: z.string().trim().min(1).max(80).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const { email, password, name } = registrationSchema.parse(await request.json());
    const client = await clientPromise;
    const users = client.db().collection("users");

    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ error: "An account already exists for that email." }, { status: 409 });
    }

    const now = new Date();
    const result = await users.insertOne({
      email,
      name: name ?? email.split("@")[0],
      passwordHash: await hashPassword(password),
      createdAt: now,
      preferences: { theme: "light", fontScale: 1, reducedMotion: false, soundOn: true },
    });

    return NextResponse.json({ id: result.insertedId.toString(), email }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? "Invalid registration." }, { status: 400 });
    }
    console.error("Registration failed:", error);
    return NextResponse.json({ error: "Unable to create your account. Please try again." }, { status: 500 });
  }
}
