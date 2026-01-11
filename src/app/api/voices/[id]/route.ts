import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { voiceModels } from "@/lib/db/schema";
import { fishAudio } from "@/lib/fish-audio";
import { eq } from "drizzle-orm";

// GET - 获取单个模型详情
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
    const model = await db.query.voiceModels.findFirst({
      where: eq(voiceModels.id, parseInt(id)),
    });

    if (!model) {
      return NextResponse.json({ error: "模型不存在" }, { status: 404 });
    }

    return NextResponse.json(model);
  } catch (error) {
    console.error("Get voice error:", error);
    return NextResponse.json({ error: "获取模型失败" }, { status: 500 });
  }
}

// DELETE - 删除模型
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
    const model = await db.query.voiceModels.findFirst({
      where: eq(voiceModels.id, parseInt(id)),
    });

    if (!model) {
      return NextResponse.json({ error: "模型不存在" }, { status: 404 });
    }

    // 从 Fish Audio 删除
    try {
      await fishAudio.deleteModel(model.fishModelId);
    } catch (error) {
      console.warn("Failed to delete from Fish Audio:", error);
      // 继续删除本地记录
    }

    // 从本地数据库删除
    await db.delete(voiceModels).where(eq(voiceModels.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete voice error:", error);
    return NextResponse.json({ error: "删除模型失败" }, { status: 500 });
  }
}
