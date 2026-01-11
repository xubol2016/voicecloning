import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import bcrypt from "bcryptjs";

// GET - 检查是否需要初始设置
export async function GET() {
  try {
    const existingUser = await db.query.users.findFirst();
    return NextResponse.json({
      needsSetup: !existingUser,
    });
  } catch {
    // 数据库可能还不存在，需要设置
    return NextResponse.json({
      needsSetup: true,
    });
  }
}

// POST - 首次设置密码
export async function POST(request: NextRequest) {
  try {
    // 检查是否已存在用户
    let existingUser = null;
    try {
      existingUser = await db.query.users.findFirst();
    } catch {
      // 数据库表可能不存在，忽略
    }

    if (existingUser) {
      return NextResponse.json(
        { error: "密码已设置，无法重复设置" },
        { status: 400 }
      );
    }

    const { password } = await request.json();

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "密码长度至少为6位" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await db.insert(users).values({
      username: "admin",
      passwordHash,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Setup error:", error);
    return NextResponse.json({ error: "设置失败" }, { status: 500 });
  }
}
