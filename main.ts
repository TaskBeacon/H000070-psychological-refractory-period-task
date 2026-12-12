import * as psyflow from "psyflow-web";
import yaml from "./config/config.yaml?raw";
import {
  StimBank, SubInfo, TaskSettings, TrialBuilder, mountTaskApp, next_trial_id,
  parsePsyflowConfig, reset_trial_counter, set_trial_context, type ReducedTrialRow,
} from "psyflow-web";
import {runTrial} from "./src/run_trial";
import {plans,summary,type Plan} from "./src/utils";

type Settings = TaskSettings & Record<string,unknown>;
const ID = "H000070-psychological-refractory-period-task";

function wait(bank:StimBank, id:string, index:number, vars?:(rows:ReducedTrialRow[])=>Record<string,unknown>) {
  const t = new TrialBuilder({trial_id:id,block_id:id,trial_index:index,condition:id});
  const u = t.excludeFromReduced().unit(id).addStim(vars ?
    (_s,r) => bank.get_and_format(id,vars(r.getReducedRows())) : bank.get(id));
  set_trial_context(u,{trial_id:id,phase:id,valid_keys:["space"],block_id:id,condition_id:id,
    task_factors:{stage:id},stim_id:id});
  u.waitAndContinue({keys:["space"]});
  return t.build();
}

export function build(s:Settings,b:StimBank) {
  reset_trial_counter();
  const seed = Number(s.plan_seed);
  const practice = plans(Number(s.practice_repetitions_per_cell),seed,true);
  const scored = plans(Number(s.preview_mode==="demo" ? s.demo_repetitions_per_cell : s.scored_repetitions_per_cell),seed);
  function one(p:Plan) {
    const t = new TrialBuilder({trial_id:next_trial_id(),block_id:p.is_practice?"practice":"scored",
      trial_index:p.trial_index_in_block,condition:p.condition});
    return runTrial(t,p,{settings:s,stimBank:b}).build();
  }
  return [
    wait(b,"instruction",-2), ...practice.map(one),
    wait(b,"practice_summary",-1), ...scored.map(one),
    wait(b,"good_bye",9999,rows=>{
      const z = summary(rows);
      return {a1:(z.task1_accuracy*100).toFixed(1)+"%", a2:(z.task2_accuracy*100).toFixed(1)+"%",
        effect:z.prp_effect===null?"N/A":(z.prp_effect*1000).toFixed(0)};
    }),
  ];
}

export async function main(root:HTMLElement) {
  const p = parsePsyflowConfig(yaml,import.meta.url);
  const urls = {
    tone_low:new URL("./assets/tone_low_40ms.wav",import.meta.url).href,
    tone_high:new URL("./assets/tone_high_40ms.wav",import.meta.url).href,
  };
  const tones = Object.entries(urls).map(([name,url]) => {
    const spec = p.stim_config[name];
    if (spec.type !== "sound") throw Error("Expected sound stimulus " + name);
    spec.file = url;
    return spec;
  });
  // Release runners expose decoded-buffer preloading. Older runners can warm the HTTP cache.
  const preload = Reflect.get(psyflow,"preloadPsyflowAudio");
  if (typeof preload === "function") await preload(tones);
  else await Promise.all(tones.map(async spec => {
    const r = await fetch(spec.file);
    if (!r.ok || (await r.arrayBuffer()).byteLength < 1024) throw Error("Missing PRP tone");
  }));
  const s = TaskSettings.from_dict(p.task_config) as Settings;
  s.triggers = p.trigger_config;
  const b = new StimBank(p.stim_config);
  return mountTaskApp({root,task_id:ID,task_name:"Psychological Refractory Period Task",
    task_description:"Classify a tone and a letter on each trial. Use headphones or speakers.",
    settings:s,subInfo:new SubInfo(p.subform_config),stimBank:b,buildTrials:()=>build(s,b)});
}

export default main;
