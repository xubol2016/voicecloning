import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { ttsHistory } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { readFile, unlink } from "fs/promises";
import { join } from "path";

const STORAGE_DIR = join(process.cwd(), "storage", "audio");

// GET - 获取历史记录详情或下载音频
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const history = await db.query.ttsHistory.findFirst({
      where: eq(ttsHistory.id, parseInt(id)),
    });

    if (!history) {
      return NextResponse.json({ error: "记录不存在" }, { status: 404 });
    }

    // 检查是否要下载音频
    const download = request.nextUrl.searchParams.get("download");
    if (download === "true" && history.audioFileName) {
      const filePath = join(STORAGE_DIR, history.audioFileName);
      try {
        const audioBuffer = await readFile(filePath);
        return new NextResponse(audioBuffer, {
          headers: {
            "Content-Type": `audio/${history.format}`,
            "Content-Disposition": `attachment; filename="${history.audioFileName}"`,
          },
        });
      } catch {
        return NextResponse.json({ error: "音频文件不存在" }, { status: 404 });
      }
    }

    return NextResponse.json(history);
  } catch (error) {
    console.error("Get history error:", error);
    return NextResponse.json({ error: "获取记录失败" }, { status: 500 });
  }
}

// DELETE - 删除历史记录
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const history = await db.query.ttsHistory.findFirst({
      where: eq(ttsHistory.id, parseInt(id)),
    });

    if (!history) {
      return NextResponse.json({ error: "记录不存在" }, { status: 404 });
    }

    // 删除本地音频文件
    if (history.audioFileName) {
      try {
        const filePath = join(STORAGE_DIR, history.audioFileName);
        await unlink(filePath);
      } catch (error) {
        console.warn("Failed to delete audio file:", error);
      }
    }

    // 删除数据库记录
    await db.delete(ttsHistory).where(eq(ttsHistory.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete history error:", error);
    return NextResponse.json({ error: "删除记录失败" }, { status: 500 });
  }
}
