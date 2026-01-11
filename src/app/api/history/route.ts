import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { ttsHistory } from "@/lib/db/schema";
import { desc, count } from "drizzle-orm";

// GET - 获取历史记录列表
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = (page - 1) * limit;

    const items = await db
      .select()
      .from(ttsHistory)
      .orderBy(desc(ttsHistory.createdAt))
      .limit(limit)
      .offset(offset);

    // 获取总数
    const [{ total }] = await db
      .select({ total: count() })
      .from(ttsHistory);

    return NextResponse.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get history error:", error);
    return NextResponse.json({ error: "获取历史记录失败" }, { status: 500 });
  }
}
