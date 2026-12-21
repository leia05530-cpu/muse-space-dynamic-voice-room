import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

type State = ApiResponse<typeof api, "getState">;
type Settings = NonNullable<State["settings"]>;
type Expr = "开心" | "惊讶" | "困倦" | "害羞" | "思考" | "元气" | "平静";
type Cat = "时段" | "季节" | "物件" | "通用";
interface Line { text: string; cat: Cat; tag: string; expr: Expr; customId?: number }

const PERIODS = ["清晨", "上午", "中午", "下午", "傍晚", "夜晚", "深夜"] as const;
const SEASONS = ["春天", "夏天", "秋天", "冬天"] as const;
const OBJECTS = ["窗户", "书架", "茶杯", "台灯", "绿植", "收音机", "沙发", "挂画"] as const;
const EXPRS: Expr[] = ["开心", "惊讶", "困倦", "害羞", "思考", "元气", "平静"];
const HAIR = ["#f2a7bb", "#8a5a3b", "#3a3238", "#7aa7e8", "#b79ae0", "#eec27a", "#7fc8a9"];
const OUTFIT = ["#ff7a6b", "#2a9d8f", "#ffd166", "#9b7ed9", "#6abf69", "#5b8def"];

const L = (text: string, cat: Cat, tag: string, expr: Expr): Line => ({ text, cat, tag, expr });

export const LINES: Line[] = [
  // 时段 24
  L("早上好呀，{call}！新的一天，{name}已经元气满满啦！", "时段", "清晨", "元气"),
  L("清晨的空气最清新了，先伸个大大的懒腰吧。", "时段", "清晨", "开心"),
  L("太阳刚露头，窗帘缝里都是金色的光呢。", "时段", "清晨", "平静"),
  L("早餐吃了吗？{name}想陪你一起吃热乎乎的。", "时段", "清晨", "开心"),
  L("上午好，今天想先做哪一件重要的事呢？", "时段", "上午", "思考"),
  L("阳光正好，适合把计划一项一项划掉。", "时段", "上午", "元气"),
  L("专注的时候，{name}就在旁边安安静静陪着你。", "时段", "上午", "平静"),
  L("中午啦，该补充能量了，{call}别饿着肚子哦。", "时段", "中午", "开心"),
  L("午饭想吃什么？热汤配米饭，听起来就很幸福。", "时段", "中午", "思考"),
  L("吃完饭小憩一会儿，下午才有精神呀。", "时段", "中午", "困倦"),
  L("下午茶时间到，休息五分钟再继续吧。", "时段", "下午", "开心"),
  L("下午的阳光斜斜的，照得房间暖洋洋的。", "时段", "下午", "平静"),
  L("有点犯困了吧？站起来活动活动肩膀。", "时段", "下午", "元气"),
  L("傍晚的天空像打翻了颜料盘，真好看。", "时段", "傍晚", "开心"),
  L("忙了一天辛苦啦，{call}，回家就好好放松。", "时段", "傍晚", "平静"),
  L("晚饭的香气飘过来了，肚子咕咕叫了呢。", "时段", "傍晚", "害羞"),
  L("夕阳下散散步，把烦恼都留在风里。", "时段", "傍晚", "平静"),
  L("夜幕降临，房间的灯光变得好温柔。", "时段", "夜晚", "平静"),
  L("晚上好呀，今天有没有什么开心的小事？", "时段", "夜晚", "开心"),
  L("洗个热水澡，把一天的疲惫都冲掉吧。", "时段", "夜晚", "开心"),
  L("星星出来了，{name}数到第三颗就困了。", "时段", "夜晚", "困倦"),
  L("这么晚还没睡，{call}是在想什么心事吗？", "时段", "深夜", "思考"),
  L("深夜适合听一首慢歌，然后乖乖睡觉哦。", "时段", "深夜", "困倦"),
  L("熬夜对身体不好，{name}会心疼的，快休息吧。", "时段", "深夜", "害羞"),
  // 季节 16
  L("春天的风软软的，花瓣都飘进窗户啦。", "季节", "春天", "开心"),
  L("春天适合种一颗小种子，看它慢慢长大。", "季节", "春天", "思考"),
  L("樱花开的时候，我们一起去野餐好不好？", "季节", "春天", "元气"),
  L("春雨过后，空气里都是青草的味道。", "季节", "春天", "平静"),
  L("夏天好热呀，想吃一大口冰镇西瓜！", "季节", "夏天", "元气"),
  L("蝉鸣声声，夏天的午后最适合打盹了。", "季节", "夏天", "困倦"),
  L("冰汽水的气泡，噼里啪啦，像夏天的烟花。", "季节", "夏天", "开心"),
  L("夏夜的萤火虫，像星星掉进了草丛里。", "季节", "夏天", "惊讶"),
  L("秋天的叶子金灿灿的，踩上去沙沙响。", "季节", "秋天", "开心"),
  L("秋高气爽，最适合登高望远啦。", "季节", "秋天", "元气"),
  L("烤红薯的香气，是秋天专属的幸福。", "季节", "秋天", "开心"),
  L("秋风有点凉，{call}记得加件外套哦。", "季节", "秋天", "平静"),
  L("下雪啦！世界变得白白软软的，像棉花糖。", "季节", "冬天", "惊讶"),
  L("冬天就要窝在暖暖的被子里看书。", "季节", "冬天", "困倦"),
  L("热可可加棉花糖，冬天的小确幸就是它。", "季节", "冬天", "开心"),
  L("手冷不冷？{name}把暖手宝分你一半。", "季节", "冬天", "害羞"),
  // 物件 16
  L("窗外风景真好，{name}能看一整天都不腻。", "物件", "窗户", "平静"),
  L("打开窗透透气，新鲜空气进来啦！", "物件", "窗户", "元气"),
  L("书架上这本还没看完，今晚继续读吧。", "物件", "书架", "思考"),
  L("每一本书里，都藏着一个小小的世界。", "物件", "书架", "平静"),
  L("茶还烫着呢，小口小口慢慢喝。", "物件", "茶杯", "开心"),
  L("这杯茶香香的，{call}也来一杯吗？", "物件", "茶杯", "开心"),
  L("台灯一开，房间立刻变得好温馨。", "物件", "台灯", "平静"),
  L("灯光下看书，眼睛会累，记得休息哦。", "物件", "台灯", "思考"),
  L("小绿植又长新叶子啦，生命力真强。", "物件", "绿植", "惊讶"),
  L("给绿植浇点水，它会悄悄说谢谢的。", "物件", "绿植", "开心"),
  L("收音机里放的是老歌，听着好怀念。", "物件", "收音机", "平静"),
  L("跟着音乐摇摆起来，烦恼全都甩掉！", "物件", "收音机", "元气"),
  L("沙发软软的，坐下去就不想起来了。", "物件", "沙发", "困倦"),
  L("在沙发上抱着抱枕发呆，也是一种休息。", "物件", "沙发", "平静"),
  L("这幅画越看越喜欢，颜色搭配得真好。", "物件", "挂画", "思考"),
  L("挂画里的风景，让人想去远方旅行。", "物件", "挂画", "开心"),
  // 通用 + 性格 16
  L("嘿嘿，被{call}点到啦，{name}好开心！", "通用", "通用", "害羞"),
  L("今天也要一起加油哦，{call}！", "通用", "通用", "元气"),
  L("不管发生什么，{name}都站在你这边。", "通用", "通用", "平静"),
  L("哇，你来了！房间一下子亮起来了。", "通用", "通用", "惊讶"),
  L("想听{call}讲讲今天的故事，可以吗？", "通用", "通用", "思考"),
  L("休息一下吧，眼睛离开屏幕看看远处。", "通用", "通用", "平静"),
  L("你笑起来的样子，{name}最喜欢啦。", "通用", "通用", "害羞"),
  L("慢慢来，比较快，我们一步一步走。", "通用", "通用", "平静"),
  L("冲冲冲！今天的目标一定能拿下！", "通用", "元气", "元气"),
  L("能量满格！{name}陪你一起大干一场！", "通用", "元气", "元气"),
  L("不着急，我陪着你，慢慢来就好。", "通用", "温柔", "平静"),
  L("累了就靠一会儿，{name}的肩膀借给你。", "通用", "温柔", "害羞"),
  L("哼，才、才不是特意在等你呢！", "通用", "傲娇", "害羞"),
  L("既然你来了，就勉强陪你聊聊天吧。", "通用", "傲娇", "思考"),
  L("先理清思路，再行动，效率会更高。", "通用", "沉稳", "思考"),
  L("计划之内，稳步推进，你做得很好。", "通用", "沉稳", "平静"),
];

const DEFAULTS: Settings = {
  charName: "小满", userCall: "朋友", personality: "温柔",
  hairColor: HAIR[0] ?? "#f2a7bb", outfitColor: OUTFIT[0] ?? "#ff7a6b",
  voiceRate: 1, voicePitch: 1.15, ttsEnabled: true, setupDone: false,
};

function periodOfHour(h: number): string {
  if (h < 5) return "深夜";
  if (h < 8) return "清晨";
  if (h < 11) return "上午";
  if (h < 14) return "中午";
  if (h < 17) return "下午";
  if (h < 19) return "傍晚";
  if (h < 23) return "夜晚";
  return "深夜";
}
function seasonOfMonth(m: number): string {
  if (m >= 3 && m <= 5) return "春天";
  if (m >= 6 && m <= 8) return "夏天";
  if (m >= 9 && m <= 11) return "秋天";
  return "冬天";
}
const SKY: Record<string, string> = {
  清晨: "linear-gradient(180deg,#ffd9a0,#ffb7a5 55%,#ffe9c9)",
  上午: "linear-gradient(180deg,#a8dcff,#dff4ff)",
  中午: "linear-gradient(180deg,#7ecbff,#e8f9ff)",
  下午: "linear-gradient(180deg,#ffd9a8,#fff0d6)",
  傍晚: "linear-gradient(180deg,#7a5fa8,#ff9a76 60%,#ffd166)",
  夜晚: "linear-gradient(180deg,#1d2b53,#3a4a7a)",
  深夜: "linear-gradient(180deg,#0d1530,#22305c)",
};
const ACTS: Record<Expr, string[]> = {
  开心: ["act-bounce", "act-sway"], 惊讶: ["act-jump"], 困倦: ["act-sway", "act-nod"],
  害羞: ["act-sway", "act-nod"], 思考: ["act-nod"], 元气: ["act-jump", "act-bounce"], 平静: ["act-nod", "act-sway"],
};

function pick(pool: Line[], avoid: string): Line | null {
  if (!pool.length) return null;
  const fresh = pool.filter((l) => l.text !== avoid);
  const src = fresh.length ? fresh : pool;
  return src[Math.floor(Math.random() * src.length)] ?? null;
}

export function App() {
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const settings: Settings = state.data?.settings ?? DEFAULTS;
  const customLines = state.data?.customLines ?? [];
  const log = state.data?.log ?? [];

  const now = new Date();
  const [periodOverride, setPeriodOverride] = useState("自动");
  const [seasonOverride, setSeasonOverride] = useState("自动");
  const period = periodOverride === "自动" ? periodOfHour(now.getHours()) : periodOverride;
  const season = seasonOverride === "自动" ? seasonOfMonth(now.getMonth() + 1) : seasonOverride;

  const [bubble, setBubble] = useState("点一点房间里的东西，或者点点我，我就会说话哦。");
  const [expr, setExpr] = useState<Expr>("开心");
  const [act, setAct] = useState("act-bounce");
  const [actKey, setActKey] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [hearts, setHearts] = useState<number[]>([]);
  const [tab, setTab] = useState<"房间" | "台词库" | "设置">("房间");
  const [notice, setNotice] = useState("");
  const lastText = useRef("");
  const greeted = useRef(false);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["state"] });
  const logMut = useMutation({ mutationFn: (a: { text: string; source: string; expression: string }) => api.logSpeak(a), onSuccess: invalidate, onError: () => {} });
  const saveMut = useMutation({
    mutationFn: (s: Settings) => api.saveSettings(s),
    onSuccess: () => { invalidate(); setNotice("已保存。"); },
    onError: (e) => setNotice(`保存失败：${e instanceof Error ? e.message : "请重试"}`),
  });

  const fill = (text: string) => text.replaceAll("{name}", settings.charName).replaceAll("{call}", settings.userCall);

  function speakLine(line: Line, source: string, voice?: { rate: number; pitch: number }) {
    const text = fill(line.text);
    lastText.current = line.text;
    setBubble(text);
    setExpr(line.expr);
    const acts = ACTS[line.expr];
    setAct(acts[Math.floor(Math.random() * acts.length)] ?? "act-bounce");
    setActKey((k) => k + 1);
    if (line.expr === "害羞" || line.expr === "开心") {
      const id = Date.now() + Math.random();
      setHearts((h) => [...h.slice(-4), id]);
      setTimeout(() => setHearts((h) => h.filter((x) => x !== id)), 1700);
    }
    logMut.mutate({ text, source, expression: line.expr });
    if (!settings.ttsEnabled && !voice) { setSpeaking(false); return; }
    if (!("speechSynthesis" in window)) { setNotice("这台设备不支持语音合成，只显示台词。"); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = voice?.rate ?? settings.voiceRate;
    u.pitch = voice?.pitch ?? settings.voicePitch;
    const zh = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("zh"));
    if (zh) u.voice = zh;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
    setSpeaking(true);
    setTimeout(() => setSpeaking(false), Math.max(2500, text.length * 320));
  }

  const customAsLines: Line[] = customLines.map((c) => ({
    text: c.text, tag: c.tag, customId: c.id,
    cat: (OBJECTS as readonly string[]).includes(c.tag) ? "物件" : (PERIODS as readonly string[]).includes(c.tag) ? "时段" : (SEASONS as readonly string[]).includes(c.tag) ? "季节" : "通用",
    expr: (EXPRS.includes(c.expression as Expr) ? c.expression : "开心") as Expr,
  }));
  const allLines = useMemo(() => [...LINES, ...customAsLines], [customLines]); // eslint-disable-line react-hooks/exhaustive-deps

  function contextPool(): Line[] {
    return [
      ...allLines.filter((l) => l.tag === period),
      ...allLines.filter((l) => l.tag === period),
      ...allLines.filter((l) => l.tag === season),
      ...allLines.filter((l) => l.tag === "通用" || l.tag === settings.personality),
    ];
  }
  function onObject(obj: string) {
    const objPool = allLines.filter((l) => l.cat === "物件" && l.tag === obj);
    const line = Math.random() < 0.78 ? pick(objPool, lastText.current) : pick(contextPool(), lastText.current);
    if (line) speakLine(line, obj);
  }
  function onRandom() {
    const line = pick(contextPool(), lastText.current);
    if (line) speakLine(line, "随机");
  }
  function onCharacter() {
    const pool = [
      ...allLines.filter((l) => l.tag === "通用" || l.tag === settings.personality),
      ...allLines.filter((l) => l.tag === period),
    ];
    const line = pick(pool, lastText.current);
    if (line) speakLine(line, "角色");
  }
  function stopVoice() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  useEffect(() => {
    if (state.data?.settings?.setupDone && !greeted.current) {
      greeted.current = true;
      const line = pick(LINES.filter((l) => l.tag === periodOfHour(new Date().getHours())), "");
      if (line) { setBubble(fill(line.text)); setExpr(line.expr); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.data?.settings?.setupDone]);

  const needSetup = state.data && !state.data.settings?.setupDone;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-3xl px-3 pb-10 sm:px-4">
        {/* 状态条 */}
        <div className="flex flex-wrap items-center gap-2 py-3 text-sm">
          <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-3 py-1 font-semibold">
            {settings.charName} 的房间
          </span>
          <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-3 py-1">{season} · {period}</span>
          <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-3 py-1">{settings.personality}性格</span>
          <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-3 py-1">已互动 {state.data?.totalSpoken ?? 0} 次</span>
          <span className="ml-auto text-[var(--dim)]">{speaking ? "正在说话…" : expr}</span>
        </div>

        {state.isPending && <p className="py-10 text-center text-[var(--dim)]">正在布置房间…</p>}
        {state.error && <p className="py-6 text-center">房间加载失败，请下拉重试。</p>}

        {/* 场景 */}
        <section aria-label="角色房间" className="relative overflow-hidden rounded-[28px] border border-[var(--border)] shadow-sm" style={{ aspectRatio: "4/4.6" }}>
          <div className="absolute inset-x-0 top-0" style={{ height: "72%", background: "linear-gradient(180deg,#2a6b64,#1f4d4a)" }} />
          <div className="absolute inset-x-0 bottom-0" style={{ height: "28%", background: "repeating-linear-gradient(90deg,#b07a4a 0 46px,#a36f42 46px 48px),linear-gradient(180deg,#c08a55,#9a683c)" }} />
          <div className="absolute left-1/2 bottom-[3%] -translate-x-1/2 rounded-[50%]" style={{ width: "62%", height: "13%", background: "radial-gradient(ellipse,#e8b4a0 0 55%,#d98f76 56% 72%,#c47a63 73%)" }} />

          <ObjButton label="窗户" onClick={() => onObject("窗户")} style={{ left: "4%", top: "4%", width: "31%" }}>
            <WindowArt sky={SKY[period] ?? SKY["上午"] ?? ""} period={period} season={season} />
          </ObjButton>
          <ObjButton label="挂画" onClick={() => onObject("挂画")} style={{ right: "5%", top: "5%", width: "23%" }}>
            <PaintingArt season={season} />
          </ObjButton>
          <ObjButton label="书架" onClick={() => onObject("书架")} style={{ left: "3%", top: "40%", width: "21%" }}>
            <BookshelfArt />
          </ObjButton>
          <ObjButton label="台灯" onClick={() => onObject("台灯")} style={{ right: "4%", top: "36%", width: "17%" }}>
            <LampArt lit={period === "夜晚" || period === "深夜" || period === "傍晚"} />
          </ObjButton>
          <ObjButton label="收音机" onClick={() => onObject("收音机")} style={{ right: "23%", top: "44%", width: "16%" }}>
            <RadioArt playing={speaking} />
          </ObjButton>
          <ObjButton label="绿植" onClick={() => onObject("绿植")} style={{ left: "4%", bottom: "5%", width: "17%" }}>
            <PlantArt />
          </ObjButton>
          <ObjButton label="茶杯" onClick={() => onObject("茶杯")} style={{ left: "23%", bottom: "4%", width: "17%" }}>
            <TeaArt />
          </ObjButton>
          <ObjButton label="沙发" onClick={() => onObject("沙发")} style={{ right: "2%", bottom: "4%", width: "31%" }}>
            <SofaArt />
          </ObjButton>

          {/* 气泡 */}
          <div key={bubble + actKey} className="anim-bubble absolute left-1/2 top-[16%] z-40 w-[76%] max-w-sm -translate-x-1/2 rounded-3xl bg-[#fff7e8] px-4 py-3 text-center shadow-lg">
            <p className="text-base font-semibold leading-relaxed text-[#4a3226] sm:text-lg">{bubble}</p>
            <div className="absolute left-1/2 top-full -translate-x-1/2 border-x-8 border-t-[10px] border-x-transparent border-t-[#fff7e8]" />
          </div>

          {/* 角色 */}
          <button type="button" aria-label={`点${settings.charName}说话`} onClick={onCharacter}
            className="absolute bottom-[2%] left-1/2 z-20 w-[46%] max-w-[280px] -translate-x-1/2 cursor-pointer bg-transparent p-0">
            <span key={actKey} className={`block ${act}`}>
              <span className="anim-breathe block">
                <CharacterArt hair={settings.hairColor} outfit={settings.outfitColor} expr={expr} speaking={speaking} waving={act === "act-bounce" && expr === "元气"} />
              </span>
            </span>
            <span className="mt-0.5 inline-block rounded-full bg-black/35 px-3 py-0.5 text-xs font-semibold text-white">{settings.charName} · 点我说话</span>
          </button>

          {hearts.map((id, i) => (
            <span key={id} aria-hidden className="anim-heart absolute z-30 text-xl" style={{ left: `${42 + i * 5}%`, bottom: "46%", color: "#ff7a6b" }}>♥</span>
          ))}
        </section>

        {/* 主控制 */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={onRandom} className="flex-1 rounded-2xl bg-[var(--accent)] px-4 py-3 text-base font-bold text-[var(--on-accent)] shadow-sm active:scale-[.98]">
            随机说一句
          </button>
          <button type="button" onClick={stopVoice} disabled={!speaking} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-semibold disabled:opacity-40">
            停止语音
          </button>
          <button type="button" aria-pressed={settings.ttsEnabled}
            onClick={() => saveMut.mutate({ ...settings, setupDone: true, ttsEnabled: !settings.ttsEnabled })}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-semibold">
            语音{settings.ttsEnabled ? "开" : "关"}
          </button>
        </div>
        {notice && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{notice}</p>}

        {/* 页签 */}
        <div className="mt-5 flex gap-2" role="tablist" aria-label="功能">
          {(["房间", "台词库", "设置"] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`flex-1 rounded-2xl px-3 py-2.5 font-bold ${tab === t ? "bg-[#1f4d4a] text-white" : "bg-[var(--surface)] border border-[var(--border)]"}`}>
              {t}{t === "台词库" ? ` ${allLines.length}句` : ""}
            </button>
          ))}
        </div>

        {tab === "房间" && (
          <RoomTab period={period} season={season} periodOverride={periodOverride} seasonOverride={seasonOverride}
            setPeriodOverride={setPeriodOverride} setSeasonOverride={setSeasonOverride}
            log={log} onObject={onObject}
            onClearLog={() => api.clearLog({}).then(invalidate)} />
        )}
        {tab === "台词库" && (
          <LibraryTab lines={allLines} fill={fill} onSpeak={(l) => speakLine(l, l.tag)}
            onAdd={(text, tag, expression) => api.addLine({ text, tag, expression }).then(() => { invalidate(); setNotice("自定义台词已加入。"); })}
            onDelete={(id) => api.deleteLine({ id }).then(invalidate)} />
        )}
        {tab === "设置" && (
          <SettingsForm key={JSON.stringify(settings)} initial={settings} saving={saveMut.isPending}
            onSave={(s) => saveMut.mutate({ ...s, setupDone: true })}
            onTest={(rate, pitch) => speakLine(L(`你好呀，{call}，我是{name}，这个声音喜欢吗？`, "通用", "通用", "开心"), "试听", { rate, pitch })}
            onReset={() => api.resetAll({}).then(() => { invalidate(); setBubble("房间已经清空啦，重新认识一下吧。"); setNotice("已清空全部数据。"); })} />
        )}
      </main>

      {needSetup && (
        <SetupOverlay onDone={(s) => { saveMut.mutate({ ...s, setupDone: true }); setBubble(`你好呀，${s.userCall}！我是${s.charName}，点点房间里的东西，我就会说话哦。`); }} />
      )}
    </div>
  );
}

function ObjButton({ label, onClick, style, children }: { label: string; onClick: () => void; style: React.CSSProperties; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={`点击${label}`} onClick={onClick}
      className="group absolute z-30 cursor-pointer bg-transparent p-0 transition-transform active:scale-95" style={style}>
      <span className="block drop-shadow-md">{children}</span>
      <span className="mt-0.5 inline-block rounded-full bg-black/35 px-2 py-0.5 text-[11px] font-semibold text-white">{label}</span>
    </button>
  );
}

function WindowArt({ sky, period, season }: { sky: string; period: string; season: string }) {
  const night = period === "夜晚" || period === "深夜";
  const deco = season === "冬天" ? "#ffffff" : season === "春天" ? "#ffb7c9" : season === "秋天" ? "#f2a541" : "#bfe8a8";
  return (
    <span className="relative block overflow-hidden rounded-t-[46%] rounded-b-lg border-[6px] border-[#7a4a2b]" style={{ aspectRatio: "3/3.6", background: sky }}>
      {night ? (
        <>
          <span className="absolute right-[16%] top-[12%] block h-[22%] w-[22%] rounded-full bg-[#ffeeb8]" />
          <span className="absolute right-[8%] top-[9%] block h-[20%] w-[20%] rounded-full" style={{ background: "#26355e" }} />
          {[18, 38, 60, 78].map((x, i) => (
            <span key={x} className="anim-twinkle absolute block h-1.5 w-1.5 rounded-full bg-white" style={{ left: `${x}%`, top: `${14 + i * 13}%`, animationDelay: `${i * 0.4}s` }} />
          ))}
        </>
      ) : (
        <span className="absolute left-[14%] top-[10%] block h-[24%] w-[24%] rounded-full bg-[#ffd166] shadow-[0_0_24px_8px_rgba(255,209,102,.75)]" />
      )}
      {[12, 34, 58, 80].map((x, i) => (
        <span key={x} className="anim-fall absolute top-0 block h-2 w-2 rounded-full" style={{ left: `${x}%`, background: deco, animationDelay: `${i * 1.1}s` }} />
      ))}
      <span className="absolute bottom-0 left-0 right-0 block h-[16%] rounded-t-[50%]" style={{ background: season === "冬天" ? "#eef4fb" : season === "秋天" ? "#c97b3d" : "#5f9e6e" }} />
      <span className="absolute left-1/2 top-0 block h-full w-[5px] -translate-x-1/2 bg-[#7a4a2b]" />
      <span className="absolute left-0 top-1/2 block h-[5px] w-full bg-[#7a4a2b]" />
    </span>
  );
}

function PaintingArt({ season }: { season: string }) {
  const hill = season === "冬天" ? "#dfeaf5" : season === "秋天" ? "#e0a458" : "#7fb069";
  return (
    <svg viewBox="0 0 100 80" className="w-full" aria-hidden>
      <rect x="2" y="2" width="96" height="76" rx="4" fill="#8a5a33" />
      <rect x="9" y="9" width="82" height="62" fill="#bfe3f2" />
      <circle cx="72" cy="24" r="9" fill="#ffd166" />
      <path d="M9 71 L38 38 L56 56 L70 44 L91 71 Z" fill={hill} />
      <path d="M30 71 q6-14 12 0 Z" fill="#4e7d4a" />
    </svg>
  );
}

function BookshelfArt() {
  const colors = ["#e2604f", "#ffd166", "#2a9d8f", "#5b8def", "#9b7ed9", "#ff9a76"];
  return (
    <svg viewBox="0 0 80 110" className="w-full" aria-hidden>
      <rect x="3" y="3" width="74" height="104" rx="4" fill="#7a4a2b" />
      {[8, 42, 76].map((y, shelf) => (
        <g key={y}>
          <rect x="8" y={y} width="64" height="30" fill="#5d3820" />
          {colors.map((c, i) => (
            <rect key={c + i} x={11 + i * 10} y={y + 4 + ((i + shelf) % 3)} width="8" height={24 - ((i + shelf) % 3)} rx="1.5" fill={c} />
          ))}
        </g>
      ))}
    </svg>
  );
}

function LampArt({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 70 110" className="w-full" aria-hidden>
      {lit && <ellipse className="anim-lamp" cx="35" cy="30" rx="32" ry="28" fill="#ffd166" opacity=".55" />}
      <path d="M18 42 L26 12 H44 L52 42 Z" fill={lit ? "#ffe3a3" : "#e8dcc4"} stroke="#c9a86a" strokeWidth="2" />
      <rect x="33" y="42" width="4" height="52" fill="#6b4a2f" />
      <ellipse cx="35" cy="100" rx="16" ry="5" fill="#6b4a2f" />
    </svg>
  );
}

function RadioArt({ playing }: { playing: boolean }) {
  return (
    <span className="relative block">
      {playing && <span aria-hidden className="anim-note absolute -top-3 right-0 text-lg font-bold text-[#ffd166]">♪</span>}
      {playing && <span aria-hidden className="anim-note absolute -top-2 left-1 text-sm font-bold text-white" style={{ animationDelay: ".8s" }}>♫</span>}
      <svg viewBox="0 0 90 62" className="w-full" aria-hidden>
        <line x1="66" y1="14" x2="86" y2="-6" stroke="#d9d9d9" strokeWidth="3" strokeLinecap="round" transform="translate(0 8)" />
        <rect x="4" y="14" width="82" height="44" rx="8" fill="#c96f4a" />
        <circle cx="28" cy="36" r="14" fill="#8a4a2e" /><circle cx="28" cy="36" r="8" fill="#e8b48c" />
        <rect x="50" y="24" width="28" height="10" rx="3" fill="#ffe9c9" />
        <circle cx="57" cy="46" r="5" fill="#5d3820" /><circle cx="72" cy="46" r="5" fill="#5d3820" />
      </svg>
    </span>
  );
}

function PlantArt() {
  return (
    <svg viewBox="0 0 70 95" className="w-full" aria-hidden>
      <path d="M35 58 C20 44 12 30 14 14 C28 18 36 32 35 58Z" fill="#4e9e62" />
      <path d="M35 58 C50 44 58 30 56 14 C42 18 34 32 35 58Z" fill="#63b877" />
      <path d="M35 60 C32 42 34 26 35 8 C44 24 42 44 35 60Z" fill="#7fc98f" />
      <path d="M16 60 H54 L49 90 H21 Z" fill="#c96f4a" />
      <rect x="13" y="56" width="44" height="8" rx="3" fill="#a85738" />
    </svg>
  );
}

function TeaArt() {
  return (
    <span className="relative block">
      <span aria-hidden className="anim-steam absolute left-[38%] top-[6%] block h-5 w-1.5 rounded-full bg-white/80" />
      <span aria-hidden className="anim-steam absolute left-[56%] top-[6%] block h-5 w-1.5 rounded-full bg-white/70" style={{ animationDelay: ".7s" }} />
      <svg viewBox="0 0 90 78" className="w-full" aria-hidden>
        <rect x="8" y="52" width="74" height="6" rx="3" fill="#7a4a2b" />
        <rect x="16" y="58" width="6" height="18" fill="#5d3820" /><rect x="68" y="58" width="6" height="18" fill="#5d3820" />
        <path d="M26 28 H60 L56 50 H30 Z" fill="#fff7e8" stroke="#d9c3a5" strokeWidth="2" />
        <ellipse cx="43" cy="28" rx="17" ry="4" fill="#c98a4b" />
        <path d="M60 32 q14 2 10 11 q-3 7-13 5" fill="none" stroke="#d9c3a5" strokeWidth="4" />
        <circle cx="43" cy="40" r="5" fill="#ff7a6b" />
      </svg>
    </span>
  );
}

function SofaArt() {
  return (
    <svg viewBox="0 0 130 82" className="w-full" aria-hidden>
      <rect x="18" y="14" width="94" height="42" rx="16" fill="#e88ca0" />
      <rect x="6" y="34" width="26" height="34" rx="12" fill="#dd7d95" />
      <rect x="98" y="34" width="26" height="34" rx="12" fill="#dd7d95" />
      <rect x="26" y="46" width="78" height="22" rx="10" fill="#f2a7bb" />
      <rect x="48" y="30" width="34" height="24" rx="8" fill="#ffd166" transform="rotate(-5 65 42)" />
      <rect x="22" y="68" width="8" height="10" fill="#7a4a2b" /><rect x="100" y="68" width="8" height="10" fill="#7a4a2b" />
    </svg>
  );
}

function CharacterArt({ hair, outfit, expr, speaking, waving }: { hair: string; outfit: string; expr: Expr; speaking: boolean; waving: boolean }) {
  const blush = expr === "害羞" ? 0.95 : expr === "开心" || expr === "元气" ? 0.65 : 0.4;
  return (
    <svg viewBox="0 0 220 300" className="w-full" role="img" aria-label="角色">
      {/* 后发 */}
      <g className="anim-hair">
        <path d="M110 18 C52 18 34 62 38 128 L46 214 Q58 226 66 210 L70 150 L150 150 L154 210 Q162 226 174 214 L182 128 C186 62 168 18 110 18Z" fill={hair} />
      </g>
      {/* 腿与鞋 */}
      <rect x="88" y="238" width="15" height="40" rx="7" fill="#ffe3d0" />
      <rect x="117" y="238" width="15" height="40" rx="7" fill="#ffe3d0" />
      <ellipse cx="93" cy="284" rx="15" ry="8" fill="#5d4037" />
      <ellipse cx="127" cy="284" rx="15" ry="8" fill="#5d4037" />
      {/* 左臂 */}
      <path d="M72 168 Q46 196 52 226" fill="none" stroke="#ffe3d0" strokeWidth="17" strokeLinecap="round" />
      {/* 右臂（挥手） */}
      <g className={waving ? "act-wave-arm" : ""}>
        <path d={waving ? "M148 168 Q178 140 182 108" : "M148 168 Q174 196 168 226"} fill="none" stroke="#ffe3d0" strokeWidth="17" strokeLinecap="round" />
      </g>
      {/* 衣服 */}
      <path d="M74 156 Q110 142 146 156 L162 246 Q110 260 58 246 Z" fill={outfit} />
      <path d="M88 152 Q110 166 132 152 L126 138 Q110 148 94 138 Z" fill="#fff7e8" />
      <circle cx="110" cy="186" r="7" fill="#fff7e8" opacity=".9" />
      <path d="M58 246 Q110 260 162 246 L166 258 Q110 274 54 258Z" fill="#ffffff" opacity=".55" />
      {/* 脸 */}
      <ellipse cx="110" cy="96" rx="52" ry="56" fill="#fff0e2" />
      {/* 刘海 */}
      <path d="M56 92 C52 44 78 24 110 24 C142 24 168 44 164 92 C152 66 140 58 128 74 C120 58 100 58 92 74 C80 58 68 66 56 92Z" fill={hair} />
      <circle cx="162" cy="52" r="11" fill={outfit} />
      <circle cx="162" cy="52" r="5" fill="#ffd166" />
      {/* 眉毛 */}
      {expr === "惊讶" ? (
        <><path d="M72 84 q10-7 20-2" stroke="#7a5540" strokeWidth="3.5" fill="none" strokeLinecap="round" /><path d="M128 82 q10-5 20 2" stroke="#7a5540" strokeWidth="3.5" fill="none" strokeLinecap="round" /></>
      ) : expr === "思考" ? (
        <><path d="M72 88 q10-4 20 0" stroke="#7a5540" strokeWidth="3.5" fill="none" strokeLinecap="round" /><path d="M128 84 q10-6 20-1" stroke="#7a5540" strokeWidth="3.5" fill="none" strokeLinecap="round" /></>
      ) : (
        <><path d="M72 86 q10-5 20-1" stroke="#7a5540" strokeWidth="3.5" fill="none" strokeLinecap="round" /><path d="M128 85 q10-4 20 1" stroke="#7a5540" strokeWidth="3.5" fill="none" strokeLinecap="round" /></>
      )}
      {/* 眼睛 */}
      {expr === "开心" || expr === "元气" ? (
        <><path d="M70 104 q12-13 24 0" stroke="#43302a" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M126 104 q12-13 24 0" stroke="#43302a" strokeWidth="5" fill="none" strokeLinecap="round" /></>
      ) : expr === "困倦" ? (
        <><path d="M70 102 q12 7 24 0" stroke="#43302a" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M126 102 q12 7 24 0" stroke="#43302a" strokeWidth="5" fill="none" strokeLinecap="round" /></>
      ) : (
        <g className="anim-blink">
          <ellipse cx="82" cy="102" rx={expr === "惊讶" ? 9 : 7.5} ry={expr === "惊讶" ? 12 : 11} fill="#43302a" />
          <ellipse cx="138" cy="102" rx={expr === "惊讶" ? 9 : 7.5} ry={expr === "惊讶" ? 12 : 11} fill="#43302a" />
          <circle cx={expr === "思考" ? 86 : 85} cy="97" r="3" fill="#fff" />
          <circle cx={expr === "思考" ? 142 : 141} cy="97" r="3" fill="#fff" />
        </g>
      )}
      {/* 腮红 */}
      <ellipse cx="68" cy="122" rx="12" ry="7" fill="#ff9d9d" opacity={blush} />
      <ellipse cx="152" cy="122" rx="12" ry="7" fill="#ff9d9d" opacity={blush} />
      {/* 嘴 */}
      <g className={speaking ? "anim-mouth" : ""}>
        {expr === "惊讶" || expr === "困倦" ? (
          <ellipse cx="110" cy="130" rx={expr === "困倦" ? 9 : 7} ry={expr === "困倦" ? 11 : 9} fill="#a34a3f" />
        ) : expr === "元气" || (expr === "开心" && speaking) ? (
          <path d="M94 124 Q110 146 126 124 Q110 132 94 124Z" fill="#a34a3f" />
        ) : expr === "思考" ? (
          <path d="M100 132 q10-5 20 0" stroke="#a34a3f" strokeWidth="4" fill="none" strokeLinecap="round" />
        ) : expr === "害羞" ? (
          <path d="M102 130 q8 6 16 0" stroke="#a34a3f" strokeWidth="4" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M98 126 Q110 138 122 126" stroke="#a34a3f" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        )}
      </g>
      {expr === "困倦" && <text x="168" y="70" fontSize="22" fontWeight="bold" fill="#bcd3ff">z</text>}
      {expr === "思考" && <text x="166" y="66" fontSize="24" fontWeight="bold" fill="#ffd166">?</text>}
    </svg>
  );
}

function RoomTab(props: {
  period: string; season: string; periodOverride: string; seasonOverride: string;
  setPeriodOverride: (v: string) => void; setSeasonOverride: (v: string) => void;
  log: State["log"]; onObject: (o: string) => void; onClearLog: () => void;
}) {
  return (
    <section className="mt-4 space-y-4">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <h2 className="font-bold">点物件，她会说话</h2>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {OBJECTS.map((o) => (
            <button key={o} type="button" onClick={() => props.onObject(o)}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2.5 font-semibold active:scale-95">{o}</button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">时段
            <select aria-label="选择时段" value={props.periodOverride} onChange={(e) => props.setPeriodOverride(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
              <option value="自动">自动（现在：{periodOfHour(new Date().getHours())}）</option>
              {PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">季节
            <select aria-label="选择季节" value={props.seasonOverride} onChange={(e) => props.setSeasonOverride(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
              <option value="自动">自动（现在：{seasonOfMonth(new Date().getMonth() + 1)}）</option>
              {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>
        <p className="mt-2 text-sm text-[var(--dim)]">当前按「{props.season} · {props.period}」抽台词，手动切换可以预览其他时段和季节的窗外与台词。</p>
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">最近说过</h2>
          {props.log.length > 0 && (
            <button type="button" onClick={props.onClearLog} className="rounded-full border border-[var(--border)] px-3 py-1 text-sm">清空记录</button>
          )}
        </div>
        {props.log.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">还没有互动记录，点一点房间里的东西吧。</p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--border)]">
            {props.log.slice(0, 12).map((l) => (
              <li key={l.id} className="py-2 text-sm">
                <span className="mr-2 rounded-full bg-[var(--bg)] border border-[var(--border)] px-2 py-0.5 text-xs">{l.source} · {l.expression}</span>
                {l.text}
                <span className="ml-2 text-xs text-[var(--dim)]">{new Date(l.createdAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function LibraryTab(props: {
  lines: Line[]; fill: (t: string) => string; onSpeak: (l: Line) => void;
  onAdd: (text: string, tag: string, expr: Expr) => Promise<void>; onDelete: (id: number) => void;
}) {
  const [filter, setFilter] = useState<string>("全部");
  const [q, setQ] = useState("");
  const [text, setText] = useState("");
  const [tag, setTag] = useState("通用");
  const [expr, setExpr] = useState<Expr>("开心");
  const [err, setErr] = useState("");
  const shown = props.lines.filter((l) =>
    (filter === "全部" || (filter === "我的" ? l.customId != null : l.cat === filter)) &&
    (q.trim() === "" || props.fill(l.text).includes(q.trim()) || l.tag.includes(q.trim())));
  const tags = ["通用", ...PERIODS, ...SEASONS, ...OBJECTS, "元气", "温柔", "傲娇", "沉稳"];
  return (
    <section className="mt-4 space-y-4">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <h2 className="font-bold">加一句我的台词</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">可用 {"{name}"} 代表角色名、{"{call}"} 代表对你的称呼；选了物件或时段标签，就会混进对应抽取池。</p>
        <label className="mt-3 block text-sm font-semibold">台词内容
          <input {...FIELDS.addLine.text} aria-label="自定义台词内容" value={text} onChange={(e) => setText(e.target.value)}
            placeholder="例如：{call}回来啦，{name}等你好久了" className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5" />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">归入
            <select aria-label="台词归入标签" value={tag} onChange={(e) => setTag(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
              {tags.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">表情
            <select aria-label="台词表情" value={expr} onChange={(e) => setExpr(e.target.value as Expr)} className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
              {EXPRS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
          </label>
        </div>
        {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
        <button type="button" className="mt-3 w-full rounded-2xl bg-[var(--accent)] px-4 py-3 font-bold text-[var(--on-accent)]"
          onClick={() => {
            if (!text.trim()) { setErr("先写一句台词再添加。"); return; }
            setErr("");
            props.onAdd(text.trim(), tag, expr).then(() => setText("")).catch(() => setErr("添加失败，请重试。"));
          }}>加入台词库</button>
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap gap-2">
          {["全部", "时段", "季节", "物件", "通用", "我的"].map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${filter === f ? "bg-[#1f4d4a] text-white" : "border border-[var(--border)] bg-[var(--bg)]"}`}>{f}</button>
          ))}
        </div>
        <input aria-label="搜索台词" value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索台词或标签"
          className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5" />
        <p className="mt-2 text-sm text-[var(--dim)]">共 {props.lines.length} 句（内置 {LINES.length} 句），当前显示 {shown.length} 句，点任意一句试听。</p>
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {shown.map((l, i) => (
            <li key={(l.customId ?? "b") + "-" + i} className="flex items-center gap-2 py-2">
              <button type="button" onClick={() => props.onSpeak(l)} aria-label={`试听：${props.fill(l.text)}`} className="flex-1 text-left">
                <span className="mr-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-xs">{l.tag} · {l.expr}{l.customId != null ? " · 我的" : ""}</span>
                <span className="text-sm">{props.fill(l.text)}</span>
              </button>
              {l.customId != null && (
                <button type="button" aria-label="删除这句自定义台词" onClick={() => props.onDelete(l.customId ?? 0)}
                  className="shrink-0 rounded-full border border-[var(--border)] px-2.5 py-1 text-xs">删除</button>
              )}
            </li>
          ))}
          {shown.length === 0 && <li className="py-4 text-sm text-[var(--dim)]">没有符合的台词，换个筛选试试。</li>}
        </ul>
      </div>
    </section>
  );
}

function SettingsFields({ value, onChange }: { value: Settings; onChange: (s: Settings) => void }) {
  const set = (patch: Partial<Settings>) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-semibold">角色名字
          <input {...FIELDS.saveSettings.charName} aria-label="角色名字" value={value.charName} onChange={(e) => set({ charName: e.target.value })}
            placeholder="例如：小满" className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5" />
        </label>
        <label className="block text-sm font-semibold">她怎么称呼你
          <input {...FIELDS.saveSettings.userCall} aria-label="对你的称呼" value={value.userCall} onChange={(e) => set({ userCall: e.target.value })}
            placeholder="例如：朋友" className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5" />
        </label>
      </div>
      <div>
        <p className="text-sm font-semibold">性格</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {(["元气", "温柔", "傲娇", "沉稳"] as const).map((p) => (
            <button key={p} type="button" aria-pressed={value.personality === p} onClick={() => set({ personality: p })}
              className={`rounded-2xl px-2 py-2.5 font-semibold ${value.personality === p ? "bg-[#1f4d4a] text-white" : "border border-[var(--border)] bg-[var(--bg)]"}`}>{p}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-sm font-semibold">发色</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {HAIR.map((c) => (
              <button key={c} type="button" aria-label={`发色 ${c}`} aria-pressed={value.hairColor === c} onClick={() => set({ hairColor: c })}
                className={`h-9 w-9 rounded-full border-2 ${value.hairColor === c ? "border-[var(--text)] scale-110" : "border-black/10"}`} style={{ background: c }} />
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">衣服颜色</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {OUTFIT.map((c) => (
              <button key={c} type="button" aria-label={`衣服颜色 ${c}`} aria-pressed={value.outfitColor === c} onClick={() => set({ outfitColor: c })}
                className={`h-9 w-9 rounded-full border-2 ${value.outfitColor === c ? "border-[var(--text)] scale-110" : "border-black/10"}`} style={{ background: c }} />
            ))}
          </div>
        </div>
      </div>
      <label className="block text-sm font-semibold">语速 {value.voiceRate.toFixed(2)}×
        <input aria-label="语速" type="range" min={0.5} max={1.8} step={0.05} value={value.voiceRate}
          onChange={(e) => set({ voiceRate: Number(e.target.value) })} className="mt-1 w-full accent-[#e2604f]" />
      </label>
      <label className="block text-sm font-semibold">音调 {value.voicePitch.toFixed(2)}
        <input aria-label="音调" type="range" min={0.5} max={2} step={0.05} value={value.voicePitch}
          onChange={(e) => set({ voicePitch: Number(e.target.value) })} className="mt-1 w-full accent-[#e2604f]" />
      </label>
      <label className="flex items-center gap-3 text-sm font-semibold">
        <input aria-label="开启语音" type="checkbox" checked={value.ttsEnabled} onChange={(e) => set({ ttsEnabled: e.target.checked })} className="h-5 w-5 accent-[#e2604f]" />
        点击时用语音读出台词
      </label>
    </div>
  );
}

function SettingsForm(props: {
  initial: Settings; saving: boolean; onSave: (s: Settings) => void;
  onTest: (rate: number, pitch: number) => void; onReset: () => void;
}) {
  const [value, setValue] = useState<Settings>(props.initial);
  const [err, setErr] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <section className="mt-4 space-y-4">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <h2 className="mb-3 font-bold">角色与声音</h2>
        <SettingsFields value={value} onChange={setValue} />
        {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
        <div className="mt-4 flex gap-2">
          <button type="button" disabled={props.saving} className="flex-1 rounded-2xl bg-[var(--accent)] px-4 py-3 font-bold text-[var(--on-accent)] disabled:opacity-50"
            onClick={() => {
              if (!value.charName.trim() || !value.userCall.trim()) { setErr("角色名字和称呼都不能为空。"); return; }
              setErr(""); props.onSave(value);
            }}>保存设置</button>
          <button type="button" className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 font-semibold"
            onClick={() => props.onTest(value.voiceRate, value.voicePitch)}>试听声音</button>
        </div>
      </div>
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <h2 className="font-bold">清空数据</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">删除角色设置、自定义台词和互动记录，回到首次自填。</p>
        {confirmReset ? (
          <div className="mt-3 flex gap-2">
            <button type="button" className="flex-1 rounded-2xl bg-red-600 px-4 py-3 font-bold text-white"
              onClick={() => { props.onReset(); setConfirmReset(false); }}>确认清空全部</button>
            <button type="button" className="rounded-2xl border border-[var(--border)] px-4 py-3 font-semibold" onClick={() => setConfirmReset(false)}>取消</button>
          </div>
        ) : (
          <button type="button" className="mt-3 rounded-2xl border border-red-300 px-4 py-2.5 font-semibold text-red-600" onClick={() => setConfirmReset(true)}>清空全部数据</button>
        )}
      </div>
    </section>
  );
}

function SetupOverlay({ onDone }: { onDone: (s: Settings) => void }) {
  const [value, setValue] = useState<Settings>(DEFAULTS);
  const [err, setErr] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 px-3 pt-3 pb-24 sm:items-center sm:pb-3" role="dialog" aria-label="首次设置">
      <div className="max-h-[82vh] sm:max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-[var(--surface)] p-5 text-[var(--text)] shadow-2xl">
        <h2 className="text-xl font-bold">先认识一下你的房间伙伴</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">下面是示例，可以直接用，也可以清空后填你自己的。之后随时能在「设置」里改。</p>
        <div className="mt-4"><SettingsFields value={value} onChange={setValue} /></div>
        {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
        <div className="mt-5 flex gap-2">
          <button type="button" className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 font-semibold"
            onClick={() => setValue({ ...value, charName: "", userCall: "" })}>清空示例</button>
          <button type="button" className="flex-1 rounded-2xl bg-[var(--accent)] px-4 py-3 font-bold text-[var(--on-accent)]"
            onClick={() => {
              if (!value.charName.trim() || !value.userCall.trim()) { setErr("请填角色名字和她对你的称呼。"); return; }
              onDone(value);
            }}>进入房间</button>
        </div>
      </div>
    </div>
  );
}
