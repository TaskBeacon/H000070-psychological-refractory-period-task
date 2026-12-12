import {createHash} from "node:crypto";
import yaml from "../config/config.yaml?raw";
import {expect, it} from "vitest";
import {parsePsyflowConfig, TaskSettings, StimBank} from "psyflow-web";
import {plans, score, summary} from "../src/utils";
import {build} from "../main";

const practice = plans(1,70070,true);
const trial = practice.find(p => p.condition === "soa_50_low_x")!;

it("matches the native 180-item sequence and factorial cell counts", () => {
  const scored = plans(8,70070);
  for (const p of practice) expect(scored.filter(s => s.condition === p.condition)).toHaveLength(8);
  const labels = [...practice,...scored].map(p => p.condition);
  expect(createHash("sha256").update(labels.join("|")).digest("hex"))
    .toBe("658480f66053f71575e70bcc7bcf7fd1084a9e0969fcf4ef5406204a5b30a622");
});

it("uses a single fixed joint response window and excludes prompts from export", () => {
  const parsed = parsePsyflowConfig(yaml,import.meta.url);
  const settings = TaskSettings.from_dict(parsed.task_config) as TaskSettings & Record<string,unknown>;
  settings.triggers = parsed.trigger_config;
  const bank = new StimBank(parsed.stim_config);
  for (const mode of ["demo","human"]) {
    settings.preview_mode = mode;
    const rows = build(settings,bank).filter(t => !t.exclude_from_reduced);
    expect(rows).toHaveLength(mode==="demo" ? 40:180);
    expect(rows[0].units.map(u=>u.unit_label)).toEqual(["fixation","s1_soa","dual_response","iti"]);
    expect(rows[0].units[2].response_cfg).toMatchObject({keys:["f","j","k","l"],count_responses:true,terminate_on_response:false});
  }
});

it("allows reversed order, repeated keys and single omissions", () => {
  const row = score(trial, [["k",.01]], [["k",.2],["l",.23],["f",.31]], .064,2);
  expect(row).toMatchObject({response_order:"R2-R1",task1_correct:true,task2_correct:true,task2_rt:.2});
  expect(row.task1_rt).toBeCloseTo(.374);
  expect(score(trial,[],[["k",.2]],.05,2)).toMatchObject({task1_timeout:true,task1_rt:null,task2_correct:true});
  expect(score(trial,[["j",.02]],[["f",.08],["k",2]],.05,2))
    .toMatchObject({task1_correct:false,task1_rt:.02,task2_timeout:true,task2_rt:null});
});

it("uses scored correct letters only and requires two endpoints", () => {
  const a = {is_practice:false,soa:.05,task2_rt:.45,task2_correct:true};
  const b = {...a,soa:1,task2_rt:.31};
  expect(summary([a,{...b,is_practice:true},{...b,task2_rt:null}]).prp_effect).toBeNull();
  expect(summary([a,b]).prp_effect).toBeCloseTo(.14);
});
