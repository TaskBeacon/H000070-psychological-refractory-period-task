import { PythonRandom } from "psyflow-web";

export const SOAS = [.05, .15, .30, .60, 1] as const;
const toneKeys = {low: "f", high: "j"} as const;
const letterKeys = {X: "k", O: "l"} as const;

export interface Plan {
  condition: string;
  condition_id: string;
  soa: number;
  soa_ms: number;
  tone: "low" | "high";
  letter: "X" | "O";
  task1_correct_key: "f" | "j";
  task2_correct_key: "k" | "l";
  is_practice: boolean;
  trial_index_in_block: number;
}

export function plans(reps: number, base: number, practice = false): Plan[] {
  if (!Number.isInteger(reps) || reps < 1) throw Error("Invalid PRP repetitions");
  const rng = new PythonRandom(practice ? base : base + 1);
  const cells: Omit<Plan, "trial_index_in_block">[] = [];
  for (const soa of SOAS) for (const tone of ["low","high"] as const) {
    for (const letter of ["X","O"] as const) {
      const condition = "soa_" + soa * 1000 + "_" + tone + "_" + letter.toLowerCase();
      for (let i = 0; i < reps; i++) {
        cells.push({condition, condition_id: condition, soa, soa_ms: soa * 1000, tone, letter,
          task1_correct_key: toneKeys[tone], task2_correct_key: letterKeys[letter], is_practice: practice});
      }
    }
  }
  return rng.shuffle(cells).map((p,i) => ({...p, trial_index_in_block:i}));
}

type Press = [string, number];
export function score(plan: Plan, early: Press[], joint: Press[], gap: number, window: number) {
  let tone = early.find(([k,rt]) => ["f","j"].includes(k) && rt >= 0 && rt < gap);
  let letter: Press | undefined;
  for (const [key,rt] of joint) {
    if (!(rt >= 0 && rt < window)) continue;
    if (!tone && ["f","j"].includes(key)) tone = [key, gap + rt];
    if (!letter && ["k","l"].includes(key)) letter = [key, rt];
  }
  return {
    onset_gap_s: gap, response_window_s: window,
    task1_response: tone?.[0] ?? "", task1_rt: tone?.[1] ?? null,
    task1_correct: tone?.[0] === plan.task1_correct_key, task1_timeout: !tone,
    task2_response: letter?.[0] ?? "", task2_rt: letter?.[1] ?? null,
    task2_correct: letter?.[0] === plan.task2_correct_key, task2_timeout: !letter,
    response_order: tone && letter ? (tone[1] <= gap + letter[1] ? "R1-R2" : "R2-R1") : "incomplete",
    outcome: tone && letter ? "complete" : "timeout",
  };
}

export function summary(rows: Record<string, unknown>[]) {
  const scored = rows.filter(r => r.is_practice === false);
  const accuracy = (key: string) => scored.length ? scored.filter(r => r[key] === true).length / scored.length : 0;
  const means: Record<string, number | null> = {};
  for (const s of SOAS) {
    const group = scored.filter(r => r.soa === s && r.task2_correct === true && Number.isFinite(r.task2_rt));
    means["rt2_" + s*1000] = group.length ? group.reduce((a,r) => a + Number(r.task2_rt), 0) / group.length : null;
  }
  const {rt2_50:a, rt2_1000:b} = means;
  return {...means, task1_accuracy:accuracy("task1_correct"), task2_accuracy:accuracy("task2_correct"),
    prp_effect: a == null || b == null ? null : a - b};
}
