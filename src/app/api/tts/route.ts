import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { ttsHistory, voiceModels } from "@/lib/db/schema";
import { fishAudio } from "@/lib/fish-audio";
import { eq } from "drizzle-orm";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";

const STORAGE_DIR = join(process.cwd(), "storage", "audio");

// POST - 生成 TTS 语音
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      text,
      voiceModelId,
      format = "mp3",
      speed = 1.0,
      saveToLocal = false,
    } = body;

    // Validate text input
    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: "文本内容不能为空" }, { status: 400 });
    }

    // Server-side text length validation (defense in depth)
    const MAX_TEXT_LENGTH = 5000;
    if (text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: `文本长度不能超过 ${MAX_TEXT_LENGTH} 个字符` },
        { status: 400 }
      );
    }

    // Validate speed parameter range
    if (typeof speed !== "number" || speed < 0.5 || speed > 2.0) {
      return NextResponse.json(
        { error: "语速参数必须在 0.5 到 2.0 之间" },
        { status: 400 }
      );
    }

    // Validate format parameter
    const ALLOWED_FORMATS = ["mp3", "wav", "opus"];
    if (!ALLOWED_FORMATS.includes(format)) {
      return NextResponse.json(
        { error: "不支持的音频格式" },
        { status: 400 }
      );
    }

    // 获取声音模型信息
    let fishModelId: string | undefined;
    let voiceModelTitle: string | undefined;

    if (voiceModelId) {
      const model = await db.query.voiceModels.findFirst({
        where: eq(voiceModels.id, voiceModelId),
      });

      if (model) {
        fishModelId = model.fishModelId;
        voiceModelTitle = model.title;
      }
    }

    // 调用 Fish Audio TTS API
    const audioBuffer = await fishAudio.tts({
      text,
      referenceId: fishModelId,
      format: format as "mp3" | "wav" | "opus",
      prosody: {
        speed,
      },
    });

    // 创建历史记录数据
    const historyData: {
      voiceModelId: number | null;
      fishModelId: string | undefined;
      voiceModelTitle: string | undefined;
      inputText: string;
      format: string;
      speed: number;
      audioSize: number;
      isSaved: boolean;
      audioFileName?: string;
    } = {
      voiceModelId: voiceModelId || null,
      fishModelId,
      voiceModelTitle,
      inputText: text,
      format,
      speed: Math.round(speed * 100),
      audioSize: audioBuffer.byteLength,
      isSaved: saveToLocal,
    };

    // 如果需要保存到本地
    if (saveToLocal) {
      await mkdir(STORAGE_DIR, { recursive: true });
      const fileName = `${randomUUID()}.${format}`;
      const filePath = join(STORAGE_DIR, fileName);
      await writeFile(filePath, Buffer.from(audioBuffer));
      historyData.audioFileName = fileName;
    }

    // 插入历史记录
    const [history] = await db.insert(ttsHistory).values(historyData).returning();

    // 返回音频和历史记录
    return new NextResponse(audioBuffer, {
      headers: {
        "Content-Type": `audio/${format}`,
        "Content-Length": audioBuffer.byteLength.toString(),
        "X-History-Id": String(history.id),
      },
    });
  } catch (error) {
    console.error("TTS error:", error);
    return NextResponse.json({ error: "TTS 生成失败" }, { status: 500 });
  }
}
