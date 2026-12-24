# Where every number on this page comes from

Paths starting with `paper/`, `reports/` or `study/` are in https://github.com/harshil-sri/ego-vision. Paths starting with `data/` or `media/` are in this folder. Line numbers are for the paper draft of 21 December 2026.

| On the page | Source |
|---|---|
| 114 hours | `paper/draft.md` lines 11-12 and 165-166 (113.8 h inside task windows); `reports/holoassist_timing.md` line 3 |
| 1,568 recordings | `paper/draft.md` line 165; `reports/holoassist_student_speech.json` key `videos` |
| "about a third of the rate chance would give", 0.34, 34 of 100 | `paper/draft.md` line 194; `reports/holoassist_student_speech.json` key `events > instructor starts, routine > fine[0]` = 0.34 |
| 910 lines | `paper/draft.md` line 287; `reports/holoassist_fine_ci.json` key `instructor starts, routine > onsets` |
| about 2,700 by chance | Worked out here: 910 / 0.34 = 2,676, rounded |
| "Routine" = next step, follow-up, confirmation | `paper/draft.md` lines 168-169 |
| 0.40, 40 of 100 (the worker's questions) | `paper/draft.md` line 196; `reports/holoassist_student_speech.json` key `events > performer asks a question > fine[0]` = 0.398 |
| 0.99 (0.84 to 1.20), an odds ratio | `paper/draft.md` lines 249-253; `reports/holoassist_need_controlled.md` line 24 |
| 0.60 against 0.29 (validation split); 0.61 against 0.49 (test split, gap not certain) | `reports/proassist_baseline.md`, tables "val split" and "test split"; `paper/draft.md` lines 394-407 |
| 20 clips (12 routine, 8 warnings), held a few seconds, rated 1 to 5 | `paper/draft.md` lines 540-550 (2.5 to 7 s) |
| 16 raters, −0.11 (−0.54 to +0.28) | `paper/draft.md` lines 573-578; `reports/rating_study2.md`, row H3 |
| Can only detect about 0.6 points | `reports/rating_sensitivity.md` line 11; `paper/draft.md` lines 593-594 |
| 40 raters planned | `paper/draft.md` lines 565-566 |
| Furniture 0.60 (0.36 to 1.03), expert and learner turns together, human labels | `paper/draft.md` line 488; `reports/relabel_human.md` line 69 |
| Cooking, no clear effect | `paper/draft.md` lines 499-510 |
| 0.119 to 0.161 average precision | `paper/draft.md` lines 352-356; `reports/holoassist_from_video.md` lines 17 and 19 |
| Did not work on the other two datasets | `paper/draft.md` lines 370-378 |
| Corrections 0.59 times chance without matching for a mistake | `paper/draft.md` line 195 |
| Three actions chosen on the same data | `paper/draft.md` lines 172-173 |

## The minute

| On the page | Source |
|---|---|
| Hand states, instructor and ProAssist lines, all times | `data/clip.json` keys `segments`, `instructor`, `proassist` |
| Instructor 8 lines, ProAssist 6 | Length of `instructor` and `proassist` |
| ProAssist run shown | `data/clip.json` key `proassist_note`: the middle of three released runs by number of turns. The run with the most turns starts two lines in this minute while a part is going in |
| About 16 of 60 seconds with a part going in | Sum of `segments` with `state` = `fine`: 1.72 + 5.92 + 3.15 + 5.35 = 16.14 s |
| Neither started a line while a part was going in | `hand_state` of every line. For the instructor this uses the times measured on the sound. By the dataset's `label_start`, lines 3 and 5 fall just before an insert ends (`label_hand_state` = `fine`) |
| Label times differ by up to 1.45 s | `instructor[5]`: `label_start` 46.30, `start` 44.85 |
| "handheld mode" in the caption | The dataset transcript reads "hand out mode" (`label_text`). The caption is our reading of the sound |
| "A part was going in for about N of those seconds" (shown when the visitor stops early) | Worked out on the page: the part of the `fine` segments in `data/clip.json` that falls before the moment the visitor stopped, rounded to a second. At 12 s it is 1.72 + 0.19 = 1.91 |

## Pictures

- `media/minute-*.mp4`, `media/hero-*.mp4`: HoloAssist (Wang et al., ICCV 2023), licence CDLA-Permissive-2.0, video `z179-sep-06-22-switch`, 59.23 to 119.22 s. The sound was cleaned and made louder. The drawn versions were computed from the same frames. The phone files of the real footage (`hero-real-s.mp4`, `minute-real-s.mp4`) are the same frames and size, 896 x 504, at a lower bit rate. Nothing is upscaled. The page lays a light, fixed grain (`media/grain.webp`, generated noise) over the real footage in the glasses.
- `media/minute-strip.webp`: six frames of `media/minute-drawn.mp4` at 5, 15, 25, 35, 41 and 55 s, one from each ten seconds, cropped, with the orange removed so that orange only means a part going in.
- The example inside the glasses in the scroll scene is 38.8 to 43.95 s of the minute, which lies inside one `fine` segment (38.72 to 44.07 s). With reduced motion it is one frame at 34.9 s, inside another (34.76 to 37.91 s).
- In the scroll scene only the marked row is real data. The other 24 rows are made up and the page labels the picture as a diagram. In the fields of 100 marks, the number of filled marks is the ratio; which marks are filled is arbitrary.
- ProAssist lines: released evaluation outputs of ProAssist (Zhang et al., 2025).

## Two helpers (section 3)

| On the page | Source |
|---|---|
| ProAssist's words and start times | `data/clip.json`, `proassist`: its released output for this video, the middle of three runs by number of lines |
| ProAssist's voice | Generated for this page with ElevenLabs (premade voice Matilda, model `eleven_multilingual_v2`) on 24 December 2026. Free plan, so ElevenLabs is credited with a link in the footer. Where a new line starts before the last one ends, the last one is cut |
| Instructor's voice | The dataset's own recording, pitch-shifted by the dataset |
| 8 lines and 48 words, 6 lines and 113 words | Counted from the text in `data/clip.json`. They do not depend on the generated voice |
