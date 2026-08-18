import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");

function readUsersDb() {
  if (!fs.existsSync(USERS_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
  } catch (e) {
    return {};
  }
}

function writeUsersDb(data: any) {
  const dir = path.dirname(USERS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email || "local_player";
  const users = readUsersDb();
  const user = users[userId] || {};

  return NextResponse.json({
    name: user.name || session.user.name || "",
    bio: user.bio || "",
    avatarUrl: user.avatarUrl || "/default_avatar.jpg", // fallback
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email || "local_player";
  
  try {
    const formData = await req.formData();
    const name = formData.get("name") as string;
    const bio = formData.get("bio") as string;
    const avatar = formData.get("avatar") as File | null;

    const users = readUsersDb();
    if (!users[userId]) users[userId] = {};

    if (name !== null) users[userId].name = name;
    if (bio !== null) users[userId].bio = bio;

    if (avatar) {
      const AVATARS_DIR = path.join(process.cwd(), "public", "avatars");
      if (!fs.existsSync(AVATARS_DIR)) fs.mkdirSync(AVATARS_DIR, { recursive: true });

      const buffer = Buffer.from(await avatar.arrayBuffer());
      const safeFilename = `${userId.replace(/[^a-zA-Z0-9]/g, "")}-${Date.now()}.png`;
      const filePath = path.join(AVATARS_DIR, safeFilename);

      fs.writeFileSync(filePath, buffer);
      users[userId].avatarUrl = `/avatars/${safeFilename}`;
    }

    writeUsersDb(users);

    return NextResponse.json({
      ok: true,
      name: users[userId].name,
      bio: users[userId].bio,
      avatarUrl: users[userId].avatarUrl,
    });
  } catch (e: any) {
    console.error("Settings save error:", e);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
