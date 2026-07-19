import type { AnalysisResult, GameInput } from "./types";

const roster = [
  ["竹花 凛翔", ["竹花", "凛翔"]],
  ["中村 駿仁", ["中村", "駿仁"]],
  ["石塚 晃大", ["石塚", "晃大"]],
  ["宇多 俊太", ["宇多", "俊太", "しゅんた"]],
  ["福本 悠吾", ["福本", "悠吾"]],
  ["知念 翼", ["知念"]],
  ["佐藤 孝太郎", ["佐藤", "孝太郎"]],
  ["竹内 晴真", ["竹内", "晴真"]],
  ["藤山 想", ["藤山"]],
  ["八木下 大海", ["八木下"]],
  ["粂 稜真", ["粂"]],
] as const;

function count(text: string, words: readonly string[]) {
  return words.reduce((total, word) => total + text.split(word).length - 1, 0);
}

function evaluateLines(text: string, aliases: readonly string[]) {
  let score = 0;
  const details = new Set<string>();
  for (const line of text.split(/\n+/)) {
    if (!aliases.some((a) => line.includes(a))) continue;
    if (/本塁打|ホームラン/.test(line)) { score += 10; details.add("本塁打"); }
    if (/三塁打|スリーベース/.test(line)) { score += 7; details.add("三塁打"); }
    if (/二塁打|ツーベース/.test(line)) { score += 5; details.add("二塁打"); }
    if (/ヒット|安打|内野安打/.test(line)) { score += 3; details.add("安打"); }
    if (/タイムリー|適時打|打点/.test(line)) { score += 4; details.add("得点貢献"); }
    if (/四球|フォアボール|死球/.test(line)) { score += 2; details.add("出塁"); }
    if (/盗塁/.test(line) && !/盗塁死/.test(line)) { score += 2; details.add("盗塁"); }
    if (/犠打|送りバント|スクイズ/.test(line)) { score += 2; details.add("小技"); }
    if (/好捕|ファインプレー|併殺|盗塁阻止/.test(line)) { score += 4; details.add("守備貢献"); }
    if (/三振/.test(line)) score -= 1;
    if (/エラー|失策/.test(line)) score -= 2;
    if (/暴投|ワイルドピッチ/.test(line)) score -= 1;
  }
  return { score, details: [...details] };
}

export function localAnalyze(input: GameInput): AnalysisResult {
  const text = input.gameLog;
  const stats = {
    hits: count(text, ["ヒット","安打","二塁打","三塁打","本塁打","ホームラン","ツーベース","スリーベース"]),
    extraBaseHits: count(text, ["二塁打","三塁打","本塁打","ホームラン","ツーベース","スリーベース"]),
    walks: count(text, ["四球","フォアボール","死球"]),
    strikeouts: count(text, ["三振"]),
    errors: count(text, ["エラー","失策","捕球エラー","送球エラー"]),
    steals: count(text, ["盗塁"]),
    bunts: count(text, ["バント","犠打","スクイズ"]),
    wildPitches: count(text, ["暴投","ワイルドピッチ"]),
  };

  const candidates = roster
    .map(([name, aliases]) => {
      const evaluated = evaluateLines(text, aliases);
      return {
        name,
        score: evaluated.score,
        reason: evaluated.details.length ? evaluated.details.join("・") : "記録上の登場内容",
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const mvp = candidates[0] ?? { name: "選出不能", score: 0, reason: "選手名を読み取れませんでした。" };
  const win = input.ourScore > input.opponentScore;
  const draw = input.ourScore === input.opponentScore;
  const factors: AnalysisResult["factors"] = [];

  if (win) {
    factors.push({ type: "good", text: input.ourScore - input.opponentScore <= 2 ? "接戦の勝負所を取り切った。" : "複数得点差をつけて主導権を握った。" });
    if (stats.extraBaseHits >= 2) factors.push({ type: "good", text: "長打が得点効率を高めた。" });
    if (stats.errors <= 1) factors.push({ type: "good", text: "守備の大崩れを防いだ。" });
    if (stats.errors >= 2) factors.push({ type: "bad", text: "勝利したが、失策は次戦の修正点。" });
  } else if (draw) {
    factors.push({ type: "good", text: "大きく崩れず、終盤まで競った。" });
    factors.push({ type: "bad", text: "勝ち越しにつながるあと1本が課題。" });
  } else {
    factors.push({ type: "bad", text: input.opponentScore - input.ourScore <= 2 ? "接戦で得点機を1点に変え切れなかった。" : "失点が重なり主導権を失った。" });
    if (stats.strikeouts >= 5) factors.push({ type: "bad", text: "三振が多く、走者を進める打撃が不足した可能性。" });
    if (stats.errors >= 2) factors.push({ type: "bad", text: "失策によって余分な走者や失点機を与えた。" });
  }

  const opponentAnalysis = [
    `${input.opponent || "対戦相手"}の記録上の傾向です。`,
    stats.bunts >= 3 ? "小技が多い。バント守備の役割分担を試合前に確認する。" : "バント偏重は強く出ていない。通常守備を基本とする。",
    stats.steals >= 3 ? "走塁の動きが多い。クイック、牽制、捕手送球を優先する。" : "盗塁関連は多くないが、先頭出塁時は警戒する。",
  ];

  const nextActions: string[] = [];
  if (stats.errors >= 2) nextActions.push("試合前ノックは、確実に一つのアウトを取る判断を重点確認。");
  if (stats.strikeouts >= 5) nextActions.push("2ストライク後はゾーンを広げ、逆方向へ運ぶ意識を共有。");
  if (stats.walks >= 4) nextActions.push("投手は初球ストライクと、四球後の切り替えを徹底。");
  if (stats.bunts >= 3) nextActions.push("バント時の一塁カバーと三塁手のチャージを統一。");
  if (!nextActions.length) nextActions.push("初回の先頭打者出塁と先制点を最優先にする。");

  return {
    mvp: { name: mvp.name, reason: `${mvp.reason}を総合し、勝敗への影響が最も大きい候補と評価。` },
    mvpCandidates: candidates,
    stats,
    outcomeLabel: draw ? "引き分け要因" : win ? "勝因・修正点" : "敗因・評価点",
    factors,
    opponentAnalysis,
    nextActions,
  };
}
