# Psychological Refractory Period Task (Web)

The browser companion to T000070 uses two choices per task. Press F for low or J for high. Press K for X or L for O. Prioritize the tone and respond quickly to both. Enable sound before starting.

The standard trial uses 500 ms fixation, a 40 ms tone, letter onset 50, 150, 300, 600 or 1000 ms after tone onset, a 2000 ms joint window and a 500 ms fixation interval. Demo uses one repetition per cell per block, with 20 practice and 20 scored examples. Demo fixation and intertrial intervals are each 100 ms and its joint window is 600 ms. The five SOAs are unchanged.

## Responses and analysis

Both tasks remain open until the common 2 s deadline after S2. Before S2 only F/J count. After S2 the first eligible key per task wins, regardless of order. Further presses cannot correct an earlier choice. A missing tone response does not discard a valid letter response. Use `task1_timeout`, `task2_timeout`, `task1_correct` and `task2_correct` for analysis. A stage-level hit indicates an accepted key, and trigger 60 indicates no key in the joint window. Neither is a per-task score. The order field is R1-R2, R2-R1 or incomplete.

`soa` is the randomized target interval in seconds. `onset_gap_s` measures the software interval between S1 and S2. A late RT1 includes that measured interval. RT2 starts at S2. Correct-letter means use scored trials with a valid RT2, irrespective of tone correctness. Missing endpoints produce an unavailable PRP effect. Practice is exported but excluded from all scores.

Each block shuffles the five SOAs crossed with two tones and two letters, using plan seed 70070 for practice and 70071 for scored trials. The 20 practice items and 160 scored items match across platforms. Earlier versions used different orders and serial response capture. Keep their data separate.

Browser events do not establish physical audio/display latency. The release runner preloads decoded tones. Older runners can only warm the HTTP cache and may delay or miss initial sound. Validate the audio path before use. See [tone preparation](assets/README.md).

The notify workflow dispatches `html-task-updated`. `TASKBEACON_ORG_DISPATCH_TOKEN` requires `TaskBeacon/psyflow-web` Contents read/write access and may require organization approval.
