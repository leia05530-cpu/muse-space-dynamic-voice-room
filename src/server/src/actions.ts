import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const settingsShape = z.object({
  charName: z.string().trim().min(1).max(12),
  userCall: z.string().trim().min(1).max(12),
  personality: z.enum(["元气", "温柔", "傲娇", "沉稳"]),
  hairColor: z.string().trim().min(1).max(20),
  outfitColor: z.string().trim().min(1).max(20),
  voiceRate: z.number().min(0.5).max(1.8),
  voicePitch: z.number().min(0.5).max(2),
  ttsEnabled: z.boolean(),
  setupDone: z.boolean(),
});

const ok = z.object({ ok: z.literal(true) });

export const Actions = {
  getState: defineAction({
    description: "读取角色设置、自定义台词和最近的说话记录。",
    request: z.object({}),
    response: z.object({
      settings: settingsShape.nullable(),
      customLines: z.array(z.object({ id: z.number(), text: z.string(), tag: z.string(), expression: z.string() })),
      log: z.array(z.object({ id: z.number(), text: z.string(), source: z.string(), expression: z.string(), createdAt: z.string() })),
      totalSpoken: z.number(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [s] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
      const lines = await db.select().from(schema.customLines).orderBy(desc(schema.customLines.id));
      const log = await db.select().from(schema.speakLog).orderBy(desc(schema.speakLog.id)).limit(30);
      const all = await db.select({ id: schema.speakLog.id }).from(schema.speakLog);
      return {
        settings: s ? {
          charName: s.charName, userCall: s.userCall,
          personality: (["元气", "温柔", "傲娇", "沉稳"].includes(s.personality) ? s.personality : "温柔") as "元气" | "温柔" | "傲娇" | "沉稳",
          hairColor: s.hairColor, outfitColor: s.outfitColor,
          voiceRate: s.voiceRate, voicePitch: s.voicePitch,
          ttsEnabled: s.ttsEnabled === 1, setupDone: s.setupDone === 1,
        } : null,
        customLines: lines.map((l) => ({ id: l.id, text: l.text, tag: l.tag, expression: l.expression })),
        log: log.map((l) => ({ id: l.id, text: l.text, source: l.source, expression: l.expression, createdAt: l.createdAt.toISOString() })),
        totalSpoken: all.length,
      };
    },
  }),

  saveSettings: defineAction({
    description: "保存角色名字、称呼、性格、外观与语音设置。",
    request: settingsShape,
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      const row = {
        id: 1, charName: args.charName, userCall: args.userCall, personality: args.personality,
        hairColor: args.hairColor, outfitColor: args.outfitColor, voiceRate: args.voiceRate,
        voicePitch: args.voicePitch, ttsEnabled: args.ttsEnabled ? 1 : 0, setupDone: args.setupDone ? 1 : 0,
      };
      const [existing] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
      if (existing) await db.update(schema.settings).set(row).where(eq(schema.settings.id, 1));
      else await db.insert(schema.settings).values(row);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  addLine: defineAction({
    description: "添加一句自定义台词，带分类标签和表情。",
    request: z.object({
      text: z.string().trim().min(1).max(120),
      tag: z.string().trim().min(1).max(12),
      expression: z.enum(["开心", "惊讶", "困倦", "害羞", "思考", "元气", "平静"]),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db.insert(schema.customLines).values(args).returning();
      if (!row) throw new Error("添加失败，请重试");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteLine: defineAction({
    description: "删除一句自定义台词。",
    request: z.object({ id: z.number().int().positive() }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.customLines).where(eq(schema.customLines.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  logSpeak: defineAction({
    description: "记录角色刚说的一句话到互动历史。",
    request: z.object({
      text: z.string().trim().min(1).max(200),
      source: z.string().trim().min(1).max(20),
      expression: z.string().trim().min(1).max(12),
    }),
    response: ok,
    async handler(ctx, args): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      await db.insert(schema.speakLog).values(args);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  clearLog: defineAction({
    description: "清空说话记录。",
    request: z.object({}),
    response: ok,
    async handler(ctx): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.speakLog);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  resetAll: defineAction({
    description: "清空全部数据：设置、自定义台词与说话记录，回到首次自填。",
    request: z.object({}),
    response: ok,
    async handler(ctx): Promise<z.infer<typeof ok>> {
      const db = ctx.db<typeof schema>();
      await db.batch([
        db.delete(schema.settings),
        db.delete(schema.customLines),
        db.delete(schema.speakLog),
      ]);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),
} satisfies ActionsModule;
