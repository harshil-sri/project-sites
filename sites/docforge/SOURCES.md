# Where every number comes from

Paths are in https://github.com/harshil-sri/mvss-net-lite unless another repository is named.

| On the page | Value | Source |
|---|---|---|
| Parameters, MVSS-Net Lite | 45.7 million (45,717,619) | Sum of all weights used at inference in `src/model/network.py`, `backbone.py`, `fusion.py`, `constrained_conv.py`. Excludes the training-only `domain_classifier` (131,842) |
| Parameters, published MVSS-Net code | 142.8 million (142,782,335) | `models/mvssnet.py` in github.com/dong03/MVSS-Net, model as instantiated (146,880,335) minus the unused ImageNet `fc` layers (4,098,000) |
| Under a third | 45.7 / 142.8 = 0.32 | From the two rows above |
| Two ResNet-34 networks | | `src/model/backbone.py:13-14` |
| Joined at four sizes | 64, 128, 256, 512 sheets | `src/model/backbone.py:39-42`; attention per path in `src/model/fusion.py`, class `CBAMFusion` |
| Noise filter, each pixel minus what its neighbours predict | centre weight -1, the rest sum to 1 | `src/model/constrained_conv.py`, `normalize_weights` |
| Noise view from three colour channels | 3 in, 3 out | `src/model/constrained_conv.py`, class `NoiseBranchInput` |
| Decoder in steps, two outputs | | `src/model/network.py`, `up_conv3`, `up_conv2`, `up_conv1`, `seg_head`, `edge_head` |
| Page size 256 by 256 | | `src/backend/app/services/inference.py:57-73` |
| Grid sizes 64, 32, 16, 8 | | `src/model/ARCHITECTURE.md`, and the shapes recorded while running the network |
| Parameters per stack | 221,952; 1,116,416; 6,822,400; 13,114,368 (each path, ResNet stages 1 to 4, without the 9,536 of the first layer). 9,614; 37,462; 148,454; 591,622 (joined). 110,784; 442,752; 1,770,240 (decoder) | Counted from the same model files |
| 3,328 sheets | Two paths 960 + 960, joined 960, decoder 448 | Channel counts of the 15 stacks in `data/net.json` |
| Cut-off 0.97 | Set by the project's app, not by the checkpoint | `src/backend/app/services/inference.py:78-80` |
| AUC 0.84, CASIAv2 | 0.8441 | `src/reports/aggregate_multiseed.json`, `detection_head.balanced.CASIAv2.dethead_max.auc.mean`, 3 seeds, std 0.0256 |
| AUC 0.81, RTM | 0.8058 | Same file, `detection_head.balanced.RTM.dethead_max.auc.mean`, 3 seeds, std 0.0267 |
| CASIAv2 is edited photographs, RTM is scanned documents, MIDV-500 is identity documents | | `docs/student_faq.md:24` and `docs/research_paper_notes.md:94`; CASIAv2 from its public description |
| How those runs were trained and tested | 2,000 further steps from a checkpoint of a later training run (Run 4, `stage2run4_mvss_lite_ep8_bestval.pt`), an added image-level output, test split of the same two collections | `src/diagnostics/detection_head_experiment.py`, lines 1-52 (checkpoint on line 38) and 73-95 |
| "Later training run" | The maps come from epoch 5 of Stage 2 Run 1. Run 4 was started separately, from Stage 1 epoch 45 | `docs/research_paper_notes.md`, section 3.2 (Run 1, epoch 5, train loss 3.628, the loss stored in the epoch 5 file); `scripts/launch/launch_run4.sh` |
| Collections credited in the footer | Stage 1 on CASIAv2 and DEFACTO, Stage 2 on RTM and MIDV-500 | `docs/research_paper_notes.md:55-57` and `:175`; `scripts/launch/launch_run4.sh` |
| 2.8% and 83.0% of genuine images with a pixel above 0.5 | MIDV-500 and CASIAv2 | Study manuscript (preprint https://doi.org/10.2139/ssrn.7661822, under review), firing table. Not the epoch 5 checkpoint shown on the page. Run 4 is inferred from a probe in the repo with the same rule, `src/diagnostics/action0_shortcut_probe.py` (checkpoint on line 32, rule on line 105); the manuscript table does not name the checkpoint |

## MVSS-Net facts

`models/mvssnet.py` in github.com/dong03/MVSS-Net: two ResNet-50 networks (`ResNet50`, lines 211 and 312), noise layer on one grey channel (line 313), one join at the last features into the head (line 314), Sobel and edge blocks (lines 294-306), 512 by 512 example input (line 478). Paper: arXiv 2104.06832, ICCV 2021.

## Documents, masks and maps

- All six documents were made for this site. Names, shops and amounts are invented. Each has an untouched twin.
- The green glow and the green boxes come from the exact pixels that differ between the two, `img/*-uv.webp`. No model output is used in the lamp game.
- `img/*-map-e.webp` and `img/*-map-a.webp` are the region output of the epoch 5 checkpoint for the edited page and its twin, coloured on one fixed scale from 0 to 1. The highest value on any of the twelve pages is 0.93, so nothing passes 0.97.
- `img/atlas.webp` holds every channel of 15 stacks, recorded while the same checkpoint read the edited rent receipt. A rerun gave the stored output maps back exactly. Brightness is scaled per stack, joined stacks show the size of the signal without its sign, and one high-contrast sheet per stack was moved to the front so its face can be read. "Sheet 1" is therefore the front of the drawing and not channel 1, and the page says "from the front". The sheet that comes out first when a stack is picked is one with strong contrast (`best` in `data/net.json`), chosen so it can be read. Small screens draw every third sheet.
- `img/plates.webp` holds the page, the noise view and the two outputs from the same run.
- `og.png` shows the made-up rent receipt and says so on the card.
