import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  charName: text("char_name").notNull(),
  userCall: text("user_call").notNull(),
  personality: text("personality").notNull(),
  hairColor: text("hair_color").notNull(),
  outfitColor: text("outfit_color").notNull(),
  voiceRate: real("voice_rate").notNull(),
  voicePitch: real("voice_pitch").notNull(),
  ttsEnabled: integer("tts_enabled").notNull(),
  setupDone: integer("setup_done").notNull(),
});

export const customLines = sqliteTable("custom_lines", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  tag: text("tag").notNull(),
  expression: text("expression").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const speakLog = sqliteTable("speak_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  source: text("source").notNull(),
  expression: text("expression").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
