# Where every number comes from

Source repository: https://github.com/harshil-sri/SIH-2026 at commit 23af20d. Paths below are relative to it. `REPORT` is `evaluation/REPORT.md`, generated 2026-09-08.

| On the page | Source |
|---|---|
| All 24 samples got through | REPORT line 23, "Replayed 24/24 slices through the emulated diode at 1x original timing" |
| Each at least 98.7% complete | The lowest row is the Friday DDoS sample: 385,463 of 390,516 is 98.706%. The table shows it rounded, as 98.71%, so the headline says 98.7% |
| Replayed at original speed | REPORT line 23, "1x original timing" |
| Packets sent and arrived, each of the 24 rows | REPORT lines 27 to 50, columns `sent` and `captured` |
| Delivered percentage, each row | arrived divided by sent from the same rows. Rounded to two places, but never up to 100%: a row says 100% only when nothing was lost. The report prints 100.000% for some rows that lost a few packets, and this page shows those as 99.99% |
| Packets missing | sent minus arrived, same rows. DDoS: 390,516 minus 385,463 is 5,053 |
| 14 samples cut from attack windows, five days | REPORT line 19, "14 across 5 day captures". The mark on a row is its `label` column, any value except BENIGN |
| 0 bytes came back | REPORT line 11, "bytes leaked monitor -> source: 0 (PASS)". `diode/verify_diode.sh` measures it with a UDP listener on the sending side. It is not a capture of everything on the link |
| 5 of 5 test frames arrived | REPORT line 10 |
| 2 packets dropped while the test kept trying to send | REPORT line 12, "iptables OUTPUT drops in ns-monitor: 2", read from the firewall counter by `diode/verify_diode.sh`. The same script sends from the far side in a loop for up to 2 seconds, so 2 is the number dropped and not a planned number of packets |
| The link check and the samples were separate runs | REPORT line 9 dates the link check 2026-08-26. The samples are a separate step, REPORT section 2 |
| One side only sends, the other only receives | `diode/relay.py` lines 5, 39 and 70. The firewall rule is `iptables -A OUTPUT -o veth-mon -j DROP` in `diode/setup_diode.sh` |
| The rule covers IPv4 only, not IPv6 or ARP | Read from `diode/setup_diode.sh`: `iptables` filters IPv4, and no script sets an IPv6 or ARP rule. This follows from the scripts and was not captured on the wire |
| Separate two-way link to the host computer | `diode/setup_diode.sh`, "creating management veth pair for API access", added in commit 1825aeb on 2026-09-09, after the report. `scripts/live_demo.sh` uses it to reach the scoring service and the operator's screen on the host |
| 4.5 ms average, detector step alone | `evaluation/latency.json` key `mean_ms` = 4.532, and REPORT line 141 |
| 500 runs, computer with a graphics card, otherwise idle | `evaluation/latency.json` keys `n` = 500 and `device` = "cuda". REPORT section 5, "on an idle host (cuda)" |
| Seven made-up test inputs | `evaluation/bench_latency.py`, list `kinds`: seven hand-written profiles from `scripts/drive_demo.py` |
| The time leaves out the rule-based checks | `evaluation/bench_latency.py` calls `fuse()` without `detector_rows` |
| 95% within 6.0 ms | `evaluation/latency.json` key `p95_ms` = 5.967 |
| "The detector step alone, not end to end" | `evaluation/latency.json` key `note`: "in-process detector path; excludes HTTP transport" |
| XGBoost classifier for known attacks | REPORT section 3, `models/train_xgb.py` |
| LSTM autoencoder trained on ordinary traffic only | `models/lstm_ae.py` lines 2 to 5 |
| Rule-based checks for port scans, floods and other patterns | `detectors/`: beacon, dns_dga, exfil, scan, tls, volumetric |
| An alert needs a rule to fire, the models add supporting evidence | `fusion/score.py`, "evidence gating": with no detector strand the verdict is forced to OK and the score is multiplied by 0.24 |
| The models miss attacks and raise false alarms | REPORT sections 3 and 4. The page states it in words and links to the report |
| Problem SIH26145 | REPORT line 1 |
| Team of six, led by Harshil Srivastav, result pending | Stated by the project owner. Not recorded in the repository |
| His commits include the link, the replay, the models and the live pipeline | `git log` for `diode/`, `replay/`, `models/` and `serving/`, for example dad1e87, bd4b281, 4566c94 and 23af20d |

## Drawn, not measured

- The road, signs, arrows and the breaking red arrow are animations. The page says so next to the counts.
- One arrow in the strip under the boards is 10,000 arrived packets, rounded to the nearest arrow, with at least one arrow.
- The bar beside the kilometre stone is drawn to scale, one mark for each millisecond: its tip is at 4.5 ms and the yellow line at 6.0 ms.
- The still pictures in `img/` are renders of the same scene in `scene.js`.

## Left out on purpose

The page links to the evaluation report for detection quality and does not quote it. It does not quote a hackathon result, because there is none yet.

## Credits

- Traffic: CICIDS2017, Canadian Institute for Cybersecurity, University of New Brunswick: https://www.unb.ca/cic/datasets/ids-2017.html
- Typefaces: Overpass and Hind, SIL Open Font License, licence files in `fonts/`.
- Code libraries: see `vendor/README.md`.
