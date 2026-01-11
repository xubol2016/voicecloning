import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { voiceModels } from "@/lib/db/schema";
import { fishAudio } from "@/lib/fish-audio";
import { desc } from "drizzle-orm";

// GET - 获取所有声音模型
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const models = await db
      .select()
      .from(voiceModels)
      .orderBy(desc(voiceModels.createdAt));

    return NextResponse.json(models);
  } catch (error) {
    console.error("Get voices error:", error);
    return NextResponse.json({ error: "获取声音模型失败" }, { status: 500 });
  }
}

// POST - 创建新的声音克隆
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const title = formData.get("title") as string;
    const description = formData.get("description") as string | null;
    const audioFile = formData.get("audio") as File;
    const transcript = formData.get("transcript") as string | null;

    if (!title || !audioFile) {
      return NextResponse.json(
        { error: "标题和音频文件为必填" },
        { status: 400 }
      );
    }

    // 调用 Fish Audio API 创建模型
    const result = await fishAudio.createModel({
      title,
      description: description || undefined,
      audioFile,
      audioFileName: audioFile.name,
      transcript: transcript || undefined,
      visibility: "private",
    });

    // 保存到本地数据库
    const [model] = await db
      .insert(voiceModels)
      .values({
        fishModelId: result._id,
        title,
        description,
        status: result.state || "trained",
        visibility: "private",
      })
      .returning();

    return NextResponse.json(model, { status: 201 });
  } catch (error) {
    console.error("Create voice error:", error);
    return NextResponse.json({ error: "创建声音模型失败" }, { status: 500 });
  }
}
