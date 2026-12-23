# Where every number comes from

Source repository: https://github.com/harshil-sri/prometheus at commit e90dd36. File names starting `src/` are in that repository.

The results are a re-run of that code in December 2026, on a CPU, through `POST /api/init {"seed": S, "num_accounts": 2000, "num_steps": 200}` and then `POST /api/demo/run`. The control is the same run with `FeedbackLoop._retrain_decontaminated` (`src/feedback/loop.py`) replaced by a step that does nothing. That control is not in the repository. Seed 42 was run twice in each condition and repeated exactly. Seeds 7 and 123 were run once each. "Run 42" on the page means seed 42. The page shows every seed used in that re-run. Earlier checks at other bank sizes are not used.

The page loads two files made from that re-run. `RUNS` is `data/runs.json`, `NET` is `data/network.json`.

| On the page | Source |
|---|---|
| Three runs: helped once, no difference once, harm once | RUNS `caught_out_of_2`, comparing `retrained` with `control` at `last_check` and `held_out` |
| Run 42: fan-in, merchant fraud and scatter-gather, 2 against 0 | RUNS `caught_out_of_2.42`: `last_check.A4`, `last_check.A6`, `held_out.A5` |
| Run 7: both the same | RUNS `caught_out_of_2.7` |
| Run 123: card testing 0 after retraining, 2 in the control and in the first detector | RUNS `caught_out_of_2.123`: `last_check.A3`, `first_detector.A3` |
| Every flame in the trays and every cell in the table | RUNS `caught_out_of_2`, keys A1 to A6. "First test" is `first_detector`, "tested again" is `last_check`, the sealed types are `held_out` |
| Retrained twice | RUNS `caught_out_of_2.*.retrained.checks` is 2 in all three runs, one check after each retrain |
| Synthetic identity never caught | RUNS `held_out.A2` is 0 in all six conditions |
| The retrained detector ended in the same place three times | RUNS `retrained.last_check` and `retrained.held_out` are identical for 42, 7 and 123 |
| Account takeover 1 of 2 to 2 of 2 with and without retraining | RUNS `first_detector.A1` and `last_check.A1`, all six conditions |
| Six attack types, two held out of training | `src/attack/benchmark_attacks.py` lines 37 and 40 |
| Two attacks per type, caught at 0.50 or more | RUNS `settings.attacks_per_type`, `settings.catch_rule`; `src/blue/ensemble.py` line 33 |
| First detector scores: 0.00 and 0.59, 0.00 and 0.00, 0.29 and 0.29, 0.02 and 0.02 | RUNS `recipes_run_42[].first_detector_scores[].score`, rounded to two places. The first 0.00 is 0.004553 |
| "The other two differed": the first detector caught fan-in and merchant fraud 2 of 2 in runs 7 and 123, and card testing 2 of 2 in run 123 | RUNS `caught_out_of_2.7` and `.123`, `first_detector` |
| The drawn account takeover is the second one and was caught, 0.59 | RUNS `recipes_run_42[A1].drawn` and `first_detector_scores[1]` |
| The missed account takeover was made harder on purpose | RUNS `recipes_run_42[A1].first_detector_scores[0].made_harder_on_purpose`; `src/feedback/loop.py` lines 98 to 103. The first card test was too, `recipes_run_42[A3].first_detector_scores[0].made_harder_on_purpose` |
| Amounts and payments in each match figure | RUNS `recipes_run_42[].payments`, rounded to whole rupees above ₹10. `drawn` names the attack shown |
| Second account is one of the five payers in fan-in | RUNS `recipes_run_42[A4].payments`, the first and sixth rows |
| Yellow payments in the drawing are fraud | NET `edges`, fourth value, the simulator's own fraud label: 124 of 900. The 24 ordinary payments made during account takeovers are not yellow |
| Fraud is far rarer in the whole bank | 16 of 63,679 in RUNS `first_training_run_42`, against 124 of 900 in the drawing |
| 2,000 accounts, 100 merchants, 200 steps | RUNS `settings` |
| 63,679 payments before the first test, 16 of them fraud | RUNS `first_training_run_42` |
| One in 3,980 | 63,679 divided by 16 is 3,979.9 |
| 195 accounts and shops, two outside banks, 900 payments in the drawing | NET `nodes` (197, of which 2 are kind `external`) and `edges` |
| Regular income, spending on each other and at merchants | `src/twin/twin.py`, `src/twin/normal_behavior.py` |
| Attacks come from rules and templates, no language model | `src/attack/compiler.py` line 4 |
| Four models and a fifth that blends them | `src/blue/ensemble.py`, `src/blue/meta_model.py` |
| A simple rule picks what to retrain on | `src/sensitivity/engine.py` lines 91 to 110 |
| The LSTM scored close to zero in run 42 | Highest LSTM score on any payment of any attack in the re-run export: 0.0005 in the retrained run, 0.0002 in the control |
| Team of five, led by Harshil Srivastav, and his part | Team size: the member table of the project write-up (Project_Prometheus_Writeup, lines 5 to 14), which is not committed to the repository. His part from the repository's commit history: the first commit, and line authorship (`git blame`) of `src/twin/` and `src/attack/compiler.py`. Teammates also changed these files |

## Notes

- The drawing is a sample chosen around the attacks, so the share of fraud in it is far higher than in the bank. The positions mean nothing.
- One outside bank in the drawing is the source of regular income. Its payments are drawn fainter.
- The fan-in figure is laid out by who pays whom. The simulator stamps the pay-out one step before the pay-ins, so the page gives no order in time.
- The two sides did not always face identical attacks. RUNS `same_attacks_on_both_sides` gives this per run, check and type, from the re-run's own comparison. Run 42: takeover, fan-in and merchant fraud differed in both later checks; card testing and scatter-gather were identical. In runs 7 and 123 scatter-gather was not identical.
- Run 123, first check after retraining: the card tests were identical on both sides (`same_attacks_on_both_sides.123.recheck_1.A3`), 0 of 2 with retraining and 2 of 2 in the control (`run_123_recheck_1`).
- In account takeover the simulator stamps one small payment (₹318) after the ₹80,000 transfer, so the page does not say the small ones came first.
- In run 123 the control stopped after one check, with all four trained types at 2 of 2, because the loop ends when nothing is missed (`src/feedback/loop.py` line 253). All other conditions had two.
- Scatter-gather and synthetic identity were scored once, after the last check, so the page never shows a "before" for them.
- False alarms were not measured. The page gives no overall catch rate because two attacks per type cannot support one.
- `build/` holds the scripts that make the page and the pictures. It is not deployed.
