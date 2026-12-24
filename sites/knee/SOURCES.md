# Where every number on the page comes from

Paths are relative to the public repository `harshil-sri/rsna-knee`, unless they start with `sites/knee`.
The column headed `gold_auc` in `levers.csv` mixes two different tests, so the page keeps them apart: scores on the 58 labelled knees (lines 2 to 10) and public leaderboard scores (lines 11 to 16).

## First screen

| On the page | Source |
|---|---|
| 58 labelled knees, 4,407 in all | `README.md`, "The problem". Checked: `data/labels-v1/folds.csv` has 4,407 rows, 58 with `is_gold` = 1 |
| 4,349 with only a written report | 4,407 minus 58. Same file, rows with `is_gold` = 0 |
| 12 findings | `README.md` line 3, and the 12 label columns of `data/labels-v1/v1_targets.csv` |
| 0.956 macro-AUC, public leaderboard | `README.md`, "Result", and `levers.csv` line 16 |
| "a rank blend of strong public notebooks" | `levers.csv` line 16 (a 50/50 rank blend of two public models). `kaggle/nb7_versia12.ipynb`, first cell: "Everything attached is public". `kaggle/versia12-metadata.json`, `dataset_sources`: only public weight sets. `tools/make_versia11.py` calls the R7 leg `ours` in its variable names, and its own comment names it as another author's public model |
| 1.0 is perfect, 0.5 is guessing | Definition of ROC-AUC |
| Our 2.5D ConvNeXt, built by Harshil | `kaggle/nb4_train25d.ipynb` (`convnext_tiny`, three neighbouring slices as channels; sagittal, coronal and axial series), `README.md`, "Approach" 3 and "Team", and the project owner |
| Team of three; models, blending, submissions | `README.md`, "Team" ("models, fusion, submissions") |
| October 2026 | `README.md` line 3 |

## Slices

| On the page | Source |
|---|---|
| 9,864 side, 8,609 front, 5,898 top | `data/labels-v1/train_series.csv`, counts of `Anatomical_Plane` = Sagittal, Coronal, Axial (24,371 rows) |

The knee is an original model written in `sites/knee/build/knee.py`. No scan or outside 3D model was used. It is illustrative, not measured.

## The pile

4,407 marks and 58 coral ones, as above. Positions of the coral marks are random and the page says so.

## Read a report

| On the page | Source |
|---|---|
| Which words count, and the values 1.0, 0.9, 0.8, 0.6, 0.5 and 0 | `tools/weak_labels.py`, `parse_report`, lines 203 to 311. Patterns are exported by `sites/knee/build/rules.py` into `sites/knee/data/rules.json` |
| The browser version gives the same answers | `sites/knee/build/rules.py` compares it with the Python on the 67 sentences in `sites/knee/build/sentences.txt`: 0 differ. A local run over all 4,407 reports also gave 0 differences. No report text was saved or copied |
| What the legend says about no ink | `tools/weak_labels.py`: a label stays 0 when no pattern matches and when a negating word cancels one |
| "The rules on this page were our first pass. The better label table came later." | `levers.csv` line 3 (soft weak labels) and line 8 (`v1_targets`, "fused soft labels") |

All sentences on the page were written for the page. None of the eight example lines occurs in a report in the dataset. Some lines in `sites/knee/build/sentences.txt` are stock phrases that do.

## Would you keep it?

Scores on the 58, from `levers.csv`, rounded to three places.

| Idea | Score | Line |
|---|---|---|
| Train on the 58 alone | 0.507 | 2 |
| All 4,407 with labels read from the reports | 0.545 | 3 |
| Twice as many passes (4, up from 2) | 0.501 | 4 |
| Image features from the full set on Kaggle | 0.635 | 6 |
| Fixed seed, 8 passes up from 3 | 0.687 | 7 |
| Fused label table (`v1_targets`) and the shared data split | 0.769 | 8 |
| Label weights in the training | 0.750 | 9, marked REJECTED |
| 12 passes up from 8 | 0.765 | 10, marked NO GAIN and "noise" |

- Line 5 is a cancelled run with no score, so it is left out.
- "Dropped" is the log's own word or meaning on lines 4 ("WORSE than v2"), 9 and 10. "Kept" is our reading: the next runs built on it.
- "42% of the knees in that mix had no usable images, so the model learned noise" paraphrases line 4: "42% zero-window studies" and "overfit to noise".
- "Most of our runs had trained on some of those same knees": `src/train.py` and `kaggle/nb2_train.ipynb` hold out one fold of five, and `data/labels-v1/folds.csv` puts 11 or 12 of the 58 in each fold. `score_gold.py` then scores all 58. The run on line 9 may be the exception: `data/labels-v1/v1_weights.csv` is 0 for exactly the 58 labelled knees and 1 everywhere else. The notebook also prints a stricter score, where each knee is judged by a model that never saw it, but the log does not say which of the two it recorded.
- "Two of the seven ideas made up most of the climb": (0.635 - 0.545) + (0.769 - 0.687) is 0.172 of the 0.262 total.

## Public leaderboard

| On the page | Source |
|---|---|
| 0.949, one public model | `levers.csv` line 11 |
| 0.950, the full public blend that model came from | `levers.csv` line 15 (the full fork scored 0.950). Line 11 calls the 0.949 model a single arm of that fork |
| 0.956, two public models ranked and averaged half and half, the team's best | `levers.csv` line 16 |
| "All three entries below were built on models that other Kagglers had shared" | `levers.csv` lines 11, 15 and 16, and `kaggle/versia12-metadata.json`, `dataset_sources` |
| Each tick is 0.001 | The ruler runs from 0.949 to 0.959, drawn in ten equal parts |

## Credits

Public model authors: credits cell of `kaggle/nb7_versia12.ipynb`. DINOv2 features: `levers.csv` lines 2 and 6.

## Left out on purpose

Lines 12 and 13 of `levers.csv` (scores of 0.950 and 0.756) disagree with line 15, which gives 0.950 to the full fork both before and after its repair. Until the log is corrected, the page uses line 15 and shows no score from lines 12 and 13.

Leaderboard rank, team counts, top score, medals and private results. Any scan, per-study row or report text. The repository's README says the final kernel blends "our 2.5D model" with public ones; the notebook and its attached weights do not show that, so the page does not claim it. The README also says low-confidence cells were masked; the weight file does not show that either, so the page does not claim it.
