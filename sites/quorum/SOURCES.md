# Quorum demo data: sources and method

`data/run.json` is a re-run made on 23 December 2026 using the rules of the public repository at commit `192fc0c`. The file holds every full reply and is kept out of this repository and off the published site (see Other choices). `data/page.json`, the cut-down copy the page reads, is included.

Re-run on one RTX 4060 with Qwen3 models in December 2026, using the public version's rules. The laptop model is a stand-in. These are not the hackathon's Snapdragon results.

## Code followed (repository-relative)

| Rule | Where |
|---|---|
| Phone: 4 samples, the first with no suffix and the other three each with a different short one, raw prompt ending in `/no_think` | `clients/genie_client.py` (`jitters`, `wrapped_prompt`) |
| Phone: temperature 0.95, up to 512 tokens | `clients/genie_client.py` (sampler config) |
| Phone: think blocks removed; empty and repeating samples dropped; score = largest identical group / samples left | `clients/genie_client.py` (`is_degenerate_repetition`, `normalize_answer`) |
| Laptop: 3 samples, plain user message, score = largest identical group / 3 | `clients/swarm_genie_client.py` |
| Threshold 0.85 on the phone score; below it the laptop is woken | `coordinator/main.py` (`QUORUM_THRESHOLD`, `handle_message`) |
| Vote: whole replies compared after lowercasing and collapsing spaces; most votes, then higher score | `coordinator/consensus.py` (`ConsensusEngine.resolve`) |
| Questions | `benchmark/questions.json` |

There are two devices, phone and laptop.

## Method

- One RTX 4060 8 GB desktop, one model loaded at a time (phone pass, then laptop pass). No phone and no Snapdragon hardware.
- Phone: Qwen3-1.7B. Laptop: Qwen3-4B, thinking off. Qwen3-4B with thinking off stands in for Qwen3-4B-Instruct-2507, the model the public laptop client names.
- 4-bit NF4 weights (bitsandbytes), bfloat16 compute.
- Phone sampling: temperature 0.95, top-p 0.95, top-k 40, 512 new tokens. Laptop: temperature 0.7, top-p 0.8, top-k 20, 4096 new tokens. Fixed seeds.
- Scores and votes were recomputed from the raw samples by a second, separate script. All 20 questions matched the run's own results.
- Marks: each final reply and each device's best reply was read and marked. `correct` is `null` where the answer depends on convention or the reply is a judgement call. `laptop_effect` compares only the conclusion of the final reply with that of the phone's best reply. `laptop_detail_effect` compares supporting facts and clarity.
- `survivors` and `identical_groups` are zero-based sample indices.
- Think blocks are removed from all text in `run.json`.

## Counts

| | |
|---|---|
| Questions | 20 |
| Answered by the phone alone | 0 |
| Laptop woken | 20 |
| Laptop reply won the vote | 20 |
| Final reply: correct / wrong / not judged | 18 / 1 / 1 |
| Phone best reply: correct / wrong / not judged | 18 / 0 / 2 |
| Laptop best reply: correct / wrong / not judged | 18 / 1 / 1 |
| Reply text changed by asking the laptop | 20 |
| Of those, formatting only | 1 |
| Effect on the conclusion: better / same / worse | 1 / 18 / 1 |
| Effect on supporting facts or clarity: better / same / worse | 5 / 13 / 2 |

## Limits

- One run of 20 easy questions with fixed seeds (the public code draws random ones). Examples, not an accuracy measure.
- Expected answers and all marks were written by an AI agent reading the replies, not checked by a person.
- The highest phone agreement was 0.5, so every question woke the laptop. With 4 samples, passing 0.85 needs all 4 identical.
- The laptop's reply won all 20. When every reply differs, the laptop scores 1 of 3 and the phone 1 of 4, so the laptop wins on sample count whatever the content. 16 of the 20 wins were 1/3 against 1/4; in the other four (questions 1, 3, 6, 9) the laptop had repeated replies.
- Replies are compared with markdown included. In question 1 the two devices' replies differ only by bold marks and still count as different; the display text looks identical there.
- When a device's samples all differ, its best reply is simply its first sample.
- Times are per sample on the desktop GPU. They are not the phone's, the laptop's or the system's speed. A vote's ms is the sum of that device's samples.
- The phone's top-k and top-p and the laptop server's sampling defaults are not fixed by the code; the values here are assumptions. Crash exclusion and the phone-disconnect fallback were not exercised.
- Replies are model output and contain factual errors, including invented claims that name real people.
- 'text' is a display excerpt (think blocks removed, markdown marks stripped, maths rewritten as plain text, the middle of long replies replaced by an ellipsis). 'final' is the full reply with think blocks removed.
- The repository's `run_demo.ps1` and `SETUP_GUIDE.md` start a mock laptop client. Do not state what ran on the day beyond what the README says.
- The dashboard front end was not checked for extra processing of replies.
- In question 8, one phone reply named a living person in an invented claim; only that name is replaced by '[name removed]' wherever it appeared.

## What if replies were compared by conclusion

Worked out for this page from the same recorded replies. The public code compares whole replies word for word.

- No new model run. Only the recorded replies are used.
- Each reply has a `conclusion`: the final answer it gives, written the same way for replies that agree. An AI agent read all 140 replies and wrote these; no person checked them.
- A reply that contradicts itself or gives no clear answer is `unclear`. Two `unclear` replies never match.
- Each question has `whatif`: the public rules applied to conclusions instead of whole text. Phone agreement is the largest matching group divided by the samples left (a tie inside a device goes to the group seen first). At 0.85 or more the answer stays on the phone and the laptop's replies are not used. Below it, the two devices vote: most votes, then higher agreement, then the phone on an exact tie.
- `correct` follows the existing marks, and is `null` where the question was not judged.

| | |
|---|---|
| Stays on the phone | 15 |
| Laptop woken | 5 |
| Final answer from phone / laptop | 15 / 5 |
| Final conclusion: correct / wrong / not judged | 18 / 1 / 1 |
| Questions whose final conclusion differs from the whole-text run | none |

## Where each number on the page comes from

`run:` is `data/run.json`, `page:` is `data/page.json`, and `repo:` is the public repository at commit `192fc0c`. `page.json` is cut down from `run.json`: the seven replies per question shortened to an opening, their word counts, and letters for replies that count as the same. The numbers in it were checked against `run.json` when it was made.

| On the page | Source |
| --- | --- |
| The phone answers 4 times | `repo:clients/genie_client.py:81`; `run:questions[].phone.samples` |
| Three of the four copies of the question carry a short extra line, such as "Double check your logic." | `repo:clients/genie_client.py:83` (`jitters`, first four entries) |
| The laptop answers 3 times | `repo:clients/swarm_genie_client.py:52`; `run:questions[].laptop.samples` |
| The bar is 0.85, or 85% | `repo:coordinator/main.py:27,147`; `run:meta.threshold` |
| Replies compared word for word | `repo:coordinator/consensus.py:7-9` (ignores capitals and spacing only) |
| Most votes wins, and a tie goes to the device whose own replies matched more often | `repo:coordinator/consensus.py:12-40` |
| In 16 of the 20 questions, question 13 included, no two replies matched on either device, and the laptop won on 1 of 3 against 1 of 4 | largest of `run:questions[].phone.identical_groups` and `.laptop.identical_groups` is 1; `.phone.agreement` 0.25, `.laptop.agreement` 0.3333 |
| A dashboard shows each step live | `repo:dashboard/src/App.jsx:41-42` |
| Question 1: 2 of 4 phone replies match, agreement 0.50 | `run:questions[0].phone.identical_groups`, `.phone.agreement` |
| Question 1: laptop 3 of 3 | `run:questions[0].laptop.identical_groups`, `.laptop.agreement` |
| Question 1: the two replies differ by four asterisks | `run:questions[0].phone.answer`, `.laptop.answer`, `.differs_only_in_formatting` |
| 20 questions | `repo:benchmark/questions.json`; `run:meta.questions` |
| Word for word: 0 of 20 stay on the phone, all 20 wake the laptop | `run:meta.counts.local`, `run:meta.counts.woke_laptop` |
| The laptop's reply won all 20 | `run:meta.counts.winner` |
| The phone's best agreement was 0.50 | highest `run:questions[].phone.agreement` |
| Compare the answers: 15 stay, 5 wake (questions 2, 8, 13, 15, 19) | `run:meta.whatif.totals`; `run:questions[].whatif.route` |
| Final answers under both rules: 18 right, 1 wrong, 1 not marked | `run:meta.counts.final`; `run:meta.whatif.totals`; `run:questions[].correct`, `.whatif.correct` |
| Agreement and result for any chosen question, exact words | `run:questions[].phone.agreement`, `.route`, `.winner`, `.correct`; `page:questions[].exact` |
| Agreement and result for any chosen question, the answer | `run:questions[].whatif`; `page:questions[].answer` |
| Sheep question: phone 9, 8, 9, 8 and laptop 9, 9, 9 | `page:questions[1].r[].c` |
| Sheep question: the phone's own pick was already 9 | `run:questions[1].phone.answer`, `.laptop_effect` (`same`) |
| "The laptop agrees" for a chosen question under the what-if | the phone's largest group (first seen on a tie) and the laptop's give the same `page:questions[].r[].c` |
| Sun question: two phone replies hedge before calling it a star | `run:questions[10].phone.samples[0]` and `[1]`, `.final` |
| Race question: phone second, unclear, first, second and laptop first three times | `page:questions[12].r[].c`; `run:questions[12].correct` |
| Qwen3-1.7B as the phone, Qwen3-4B as the laptop, one RTX 4060, December 2026 | `run:meta.models`, `run:meta.hardware`, `run:meta.date` |
| The re-run label | `run:meta.label` |
| Harshil Srivastav built the backend and the dashboard | his own account of the work; no single file shows it |

Claims with no file behind them. They come from Harshil and are not backed by the repository or this run:

- Top 5 of 65 teams at Qualcomm's national hackathon in July 2026.
- A team of five.

`og.png` shows the first and second of these and carries no number from the run.

Clinics and law firms are named as places the idea suits. They are not customers.

## Other choices

- Replies to question 8 are not quoted, because one of them made a false claim about a real person. The page shows only what each reply concluded. `data/run.json` still holds the full text, with that person's name removed. For that reason the file is left out of this repository through `.gitignore` and out of the published site through `.vercelignore`. The `run:` keys above point into that unpublished file.
- On the slips in the building a few answers are shortened to fit (for example "Shakespeare" for William Shakespeare). Where the words would be too small to read, on phones, tablets and short laptops, the slips show only the letter of their group.
- The short answers and the right and wrong marks were made by an AI agent and checked by a second one, not by a person.
- The building, the hill, the two small rooms and the front door were modelled in code and rendered for this page. The street, the neighbours, the people, the weather and the laptop and phone screens are scenery. Only the slips, the letters, the lights and the counts carry data.
- Fonts: Young Serif and Albert Sans, both under the SIL Open Font License (`fonts/`). Motion: GSAP and Lenis (`vendor/README.md`).
