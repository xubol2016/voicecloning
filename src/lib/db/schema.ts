import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// 用户表 - 单用户系统
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().default("admin"),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// 声音模型表 - 存储 Fish Audio 模型引用
export const voiceModels = sqliteTable("voice_models", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // Fish Audio 返回的模型 ID
  fishModelId: text("fish_model_id").notNull().unique(),
  // 模型基本信息
  title: text("title").notNull(),
  description: text("description"),
  // 模型状态: pending | trained | failed
  status: text("status").notNull().default("pending"),
  // Fish Audio 的可见性设置
  visibility: text("visibility").notNull().default("private"),
  // 元数据
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// TTS 历史记录表
export const ttsHistory = sqliteTable("tts_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // 关联的声音模型（可选，因为可以使用默认声音）
  voiceModelId: integer("voice_model_id").references(() => voiceModels.id, {
    onDelete: "set null",
  }),
  // 使用的 Fish Audio 模型 ID（冗余存储，防止模型删除后丢失信息）
  fishModelId: text("fish_model_id"),
  // 声音模型名称（冗余存储）
  voiceModelTitle: text("voice_model_title"),
  // TTS 请求内容
  inputText: text("input_text").notNull(),
  // TTS 参数
  format: text("format").notNull().default("mp3"),
  speed: integer("speed").default(100), // 存储为百分比，如 100 表示 1.0
  // 生成的音频文件
  audioFileName: text("audio_file_name"), // 如果保存到本地
  audioDuration: integer("audio_duration"), // 音频时长（秒）
  audioSize: integer("audio_size"), // 文件大小（字节）
  // 是否已保存到本地
  isSaved: integer("is_saved", { mode: "boolean" }).notNull().default(false),
  // 元数据
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// 类型导出
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type VoiceModel = typeof voiceModels.$inferSelect;
export type NewVoiceModel = typeof voiceModels.$inferInsert;

export type TtsHistory = typeof ttsHistory.$inferSelect;
export type NewTtsHistory = typeof ttsHistory.$inferInsert;
