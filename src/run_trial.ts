import {set_trial_context, type StimBank, type TaskSettings, type TrialBuilder} from "psyflow-web";
import {score, type Plan} from "./utils";

type Settings = TaskSettings & Record<string,unknown>;

function events(unit: Record<string, unknown>): [string,number][] {
  const times = unit.response_times as number[];
  return (unit.responses as string[]).map((key,i) => [key,times[i]]);
}

export function runTrial(t: TrialBuilder, p: Plan, opts: {settings: Settings; stimBank: StimBank}) {
  const {settings:s, stimBank:b} = opts;
  const triggers = s.triggers as Record<string,unknown>;
  const g = (triggers.map ?? triggers) as Record<string,number>;
  const demo = s.preview_mode === "demo";
  const fd = Number(demo ? s.demo_fixation_duration : s.fixation_duration);
  const rw = Number(demo ? s.demo_response_window : s.response_window);
  const itiD = Number(demo ? s.demo_iti_duration : s.iti_duration);
  const state = {...p, phase:"dual_response", subject_id:s.subject_id, run_mode:demo ? "demo":"human",
    schedule_seed:Number(s.plan_seed) + (p.is_practice ? 0:1), block_idx:p.is_practice ? 0:1};
  Object.entries(state).forEach(([k,v]) => t.setTrialState(k,v));
  function stage(label: string, phase: string, duration: number, keys: string[], stim: string) {
    const u = t.unit(label);
    set_trial_context(u,{trial_id:t.trial_id,phase,deadline_s:duration,valid_keys:keys,block_id:t.block_id,
      condition_id:p.condition_id,task_factors:{...p,stage:phase},stim_id:stim});
    return u;
  }
  stage("fixation","fixation",fd,[],"fixation").addStim(b.get("fixation"))
    .show({duration:fd,onset_trigger:g.fixation});
  const tone = "tone_" + p.tone;
  stage("s1_soa","task1_response",p.soa,["f","j"],tone).addStim(b.get("fixation"),b.get(tone))
    .captureResponse({keys:["f","j"],duration:p.soa,onset_trigger:g[tone],
      response_trigger:{f:g.response_f,j:g.response_j},count_responses:true,terminate_on_response:false});
  const letter = "letter_" + p.letter.toLowerCase();
  const keys = ["f","j","k","l"];
  stage("dual_response","dual_response",rw,keys,letter).addStim(b.rebuild("letter",{text:p.letter}))
    .captureResponse({keys,duration:rw,onset_trigger:g[letter],count_responses:true,
      response_trigger:{f:g.response_f,j:g.response_j,k:g.response_k,l:g.response_l},
      timeout_trigger:g.timeout,terminate_on_response:false});
  stage("iti","iti",itiD,[],"fixation").addStim(b.get("fixation"))
    .show({duration:itiD,onset_trigger:g.iti});
  t.finalize(({units},_runtime,h) => {
    const early = units.s1_soa, joint = units.dual_response;
    const gap = Number(joint.onset_time_global) - Number(early.onset_time_global);
    const result = score(p,events(early),events(joint),gap,rw);
    Object.entries(result).forEach(([k,v])=>h.setTrialState(k,v));
  });
  return t;
}

export {runTrial as run_trial};
export default runTrial;
