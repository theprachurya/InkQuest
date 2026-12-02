import crypto from "node:crypto";
import { NextResponse } from "next/server";
import clientPromise from "@/lib/db";
import { hashPassword } from "@/lib/passwords";
import { seedDemoWorkspace } from "@/lib/demo-seed";

export async function POST() {
  try {
    const client = await clientPromise;
    const users = client.db().collection("users");

    const suffix = crypto.randomBytes(4).toString("hex");
    const email = `demo-${suffix}@inkquest.study`;
    const password = crypto.randomBytes(16).toString("hex");
    const passwordHash = await hashPassword(password);

    const { insertedId } = await users.insertOne({
      email,
      name: "Alex Chen (Demo)",
      bio: "B.Tech CSE · Exploring Distributed Systems, Probability & Active Recall",
      avatarUrl: "/avatars/default-avatar.svg",
      passwordHash,
      isDemo: true,
      createdAt: new Date(),
      preferences: {
        theme: "light",
        fontScale: 1,
        reducedMotion: false,
        soundOn: true,
        dailyGoalMinutes: 90,
      },
    });

    await seedDemoWorkspace(String(insertedId));

    return NextResponse.json({
      ok: true,
      email,
      password,
    });
  } catch (err) {
    console.error("Demo provision error:", err);
    return NextResponse.json({ error: "Failed to prepare demo workspace" }, { status: 500 });
  }
}
