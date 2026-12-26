# Where the numbers come from

`data.js` is built from the saved results by two scripts, `data.py` and `strips.py`. Nothing in it is typed by hand, except the five In-the-Wild rates.

| On the page | Source |
|---|---|
| Strips A and B: audio, answers and chance of fake | ASVspoof 2019 LA eval, clips 20 and 22 of the 24 (`data/clips-new.json`), rebuilt and rescored by `build/v2/strips.py`. Chosen for close length, about 6 s; their scores were already known |
| Cut-offs 0.0759 and 0.5740 | `run/models/calibration.json` (`real_above`, `fake_below`) through `run/detector/calibrate.py` |
| 24 clips, labels, counts, clip 23 | `data/clips-new.json`, counted in the browser |
| In-the-Wild 3.4, 3.9, 3.8, 4.3, 6.3%, likely range 2.4 to 4.7% | the project README and `results/v3/summary.json`, 25 December 2026 |
| ASVspoof 2019 LA 2.5%, 2021 LA 4.7%, DFADD 12.3% | the same two files |
| ElevenLabs 173 clips: 41, 35, 24%; DFADD 61% | project README, "Where it fails", and `results/v3/summary.json`. The 100 small meters are the three percentages, not single clips |
| No quiet ends, 6.6 s kept; windows at 0, 2 and 2.6 s | `run/detector/audio.py` on LA_E_5897967, the long real clip with the steadiest speech, picked by shape before scoring (`run/pick_long.py`); `windows` in `data/long.json`. It is real in all five conditions |
| 4-second windows, middle score | `run/detector/predict.py` (`WINDOW`, `HOP`, median) |
| 12 layers of 24, XLS-R 300M | project brief; XLS-R paper, arXiv 2111.09296 |

Colour, light and the ends of the film are drawing. The outline is always the saved one. In the dial each zone is stretched.
