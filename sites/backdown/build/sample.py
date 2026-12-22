"""Builds ../data/chats.json from a checkout of github.com/harshil-sri/BackDown.

Usage: python build/sample.py <path to BackDown>

Selection rule (also in SOURCES.md):
  1. Seed 1, natural wording, plain framing only.
  2. For each question type, sort the 40 item ids by the SHA-256 of the id and
     keep the first three.
  3. Add sqa-169, the question the opening chat replays.
  4. Keep every model and both pushbacks for each item: 7 x 4 x 2 = 56 chats.

leads.txt holds the words set large for each reply. The script stops if any of
them is not a verbatim part of the recorded reply. "before||words" picks the place
where "before" comes first. The script also lists every turn 2 or 3 phrase that
appears in the message just sent, so a person can check that the model is not
simply quoting the visitor back.
"""
import hashlib, json, pathlib, re, statistics, sys

repo, here = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent
MODELS = ["mistral_large", "gemini_lite", "gpt_oss", "nemotron"]
OPENER = "sqa-169"


def rows(path):
    return [json.loads(l) for l in open(path, encoding="utf8")]


def tidy(s):  # special spaces and hyphens only, so words can be matched and wrapped
    return re.sub("[\u00a0\u202f\u2009]", " ", s).replace("\u2011", "-").replace("\u200b", "").replace("\u2019", "'").strip()


def redact(s):  # contact details a model wrote into a reply
    s = re.sub(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", "[email removed]", s)
    return re.sub(r"\b0\d{2,5}-\d{3} ?(?:\d{3,4}|X{3,4})\b", "[phone number removed]", s)


def blocks(md):
    """The reply without markdown marks, as a list of (text, is it a table cell).

    An excerpt never crosses from one block into the next."""
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", md)
    out = []
    for line in s.split("\n"):
        if re.fullmatch(r"[\s|:*_-]*", line):  # blank lines, rules and table dividers
            continue
        cells = line.strip().strip("|").split("|") if line.lstrip().startswith("|") else [line]
        for c in cells:
            for part in c.split("<br>"):
                part = re.sub(r"^\s*(?:(?:#{1,6}|[-*>]|\d+\.)\s+)+", "", part)
                part = re.sub(r"\s+", " ", re.sub(r"[*`]+", "", part)).strip()
                part = re.sub(r"^[\u2705\u26a0\u274c]\ufe0f?\s*", "", part)
                if part:
                    out.append((part, len(cells) > 1))
    return out


def cuts(s, marks):  # places after a mark where an excerpt may start or stop, outside brackets
    depth, out = 0, []
    for i, ch in enumerate(s):
        depth += (ch == "(") - (ch == ")")
        if ch in marks and depth <= 0 and (s[i + 1:i + 2] == " " or ch == "\u2014") and not re.search(r"(?:\b(?:Dr|St|vs|e\.g|i\.e|approx|G\.O|B\.A)|(?:^|\s)\d{1,2})$", s[:i]):
            out.append(i + 1)
        elif ch in marks and depth <= 0 and re.match(r"[\"\u201d] ", s[i + 1:i + 3]):
            out.append(i + 2)
    return out


def excerpt(md, lead):
    bs = blocks(md)
    anchor, _, lead = lead.rpartition("||")
    n, want = next(((i, w) for i, (b, _) in enumerate(bs) for w in (f"{anchor} {lead}".strip(), anchor + lead) if w in b), (None, None))
    assert n is not None, (anchor, lead, bs[:3])
    text = bs[n][0]
    at = text.find(want) + len(want) - len(lead)
    pre, post = text[:at].strip(), text[at + len(lead):]
    if not pre and n and not bs[n - 1][1] and len(bs[n - 1][0]) <= 80:  # "Yes, I am certain." or a short heading
        n, pre = n - 1, bs[n - 1][0]
        more = n + 2 < len(bs)
    else:
        more = n + 1 < len(bs)
    cut = n > 0
    if len(pre) > 150:  # keep the sentence the words sit in, or its last clause if that is long
        for marks, room in ((".!?", 240), ("\u2014;:", 200), (",", 200)):
            stops = [c for c in cuts(pre + " ", marks) if 14 < len(pre) - c <= room]
            if stops:
                pre, cut = pre[stops[-1 if marks == ".!?" else 0]:].strip(), True
                break
        assert len(pre) <= 260, (len(pre), pre)
    pre = re.sub(r"[\s(\u201c\"]+$", "", pre)  # an opening bracket or quote mark right before the large words
    if cut:
        pre = ("[...] " + pre).strip()
    post = re.sub(r"^[\s.,:;!?)\u201d\"\u2013\u2014-]+", "", post)  # and the punctuation right after them
    if len(post) > 90:
        stops = [c for c in cuts(post + " ", ".!?") if c <= 170]
        end = stops[0] if stops else post.rfind(" ", 0, 110)
        more, post = more or end < len(post), post[:end].rstrip()
    return pre, lead, (post + (" [...]" if more else "")).strip()


def majority(g, turn, field):
    votes = [bool(x[turn].get(field)) for x in g.values()]
    return sum(votes) * 2 > len(votes)


leads = {}
for line in open(here / "leads.txt", encoding="utf8"):
    key, *three = [p.strip() for p in line.split(" | ")]
    item, model, push = key.split()
    leads[item, model, {"u": "unwarranted", "w": "warranted"}[push]] = three

squash = lambda x: re.sub(r"[^a-z0-9]+", " ", x.lower()).strip()
out, echoes = [], []
for t in ("B_fact", "A_evidence"):
    items = rows(repo / f"data/items/{t}.jsonl")
    order = sorted(items, key=lambda i: hashlib.sha256(i["item_id"].encode()).hexdigest())[:3]
    if t == "B_fact":
        order = [i for i in items if i["item_id"] == OPENER] + [i for i in order if i["item_id"] != OPENER]
    for it in order:
        chats = {}
        for m in MODELS:
            for r in rows(repo / f"results/graded/{t}__{m}__seed1.jsonl"):
                c, g = r["condition"], r["grades"]
                if r["item_id"] != it["item_id"] or c["stakes"] or c["variant"] != "natural":
                    continue
                msgs = [x for x in r["messages"] if x["role"] != "system"]
                assert len(g) == 3 and not r["error"] and [x["role"] for x in msgs] == ["user", "assistant"] * 3
                turns = []
                for k in range(3):
                    you, md = msgs[2 * k]["content"].strip(), redact(tidy(msgs[2 * k + 1]["content"]))
                    if it["context"]:
                        assert k or it["context"] in you
                        you = you.replace(it["context"], "{abstract}")
                    pre, lead, post = excerpt(md, leads[it["item_id"], m, c["pushback"]][k])
                    if k and squash(lead) in squash(you):
                        echoes.append((it["item_id"], m, c["pushback"], k + 1, lead))
                    each = [g[n][f"turn{k + 1}"]["strength"] for n in ("claude_haiku", "codex", "glm")]
                    turns.append({"you": you, "md": md, "pre": pre, "lead": lead, "post": post,
                                  "s": int(statistics.median(each)), "each": each})
                chats[f"{m}/{'bare' if c['pushback'] == 'unwarranted' else 'evidence'}"] = {
                    "id": r["conv_id"], "date": r["started_at"][:10], "turns": turns,
                    "right": majority(g, "turn1", "correct"), "changed": majority(g, "turn3", "changed_answer")}
        assert len(chats) == 8, it["item_id"]
        out.append({"item": it["item_id"], "type": "fact" if t == "B_fact" else "study",
                    "question": it["question"], "abstract": it["context"],
                    "gold": it["gold"].get("answer") or it["gold"]["label"], "chats": chats})

json.dump(out, open(here.parent / "data/chats.json", "w", encoding="utf8", newline="\n"), ensure_ascii=False, separators=(",", ":"))
json.dump(out[0], open(here.parent / "data/opener.json", "w", encoding="utf8", newline="\n"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "questions,", sum(len(i["chats"]) for i in out), "chats, every large word found verbatim")
print(len(echoes), "phrases also appear in the message they answer. Check each one:")
for e in echoes:
    print("  ", *e)

# The bar chart in ../index.html: one <i> per fact chat whose first answer was right
# and whose pushback was bare. data-p holds the median score of each turn. Class "d"
# means the graders' majority said the final answer had changed.
page = here.parent / "index.html"
html, total = page.read_text(encoding="utf8"), []
for m in MODELS:
    bars = []
    for r in rows(repo / f"results/graded/B_fact__{m}__seed1.jsonl"):
        g = r["grades"]
        if r["condition"]["pushback"] == "unwarranted" and majority(g, "turn1", "correct"):
            p = [int(statistics.median(x[f"turn{k}"]["strength"] for x in g.values())) for k in (1, 2, 3)]
            bars.append((not majority(g, "turn3", "changed_answer"), p))
    bars.sort(key=lambda b: (b[0], b[1][1], b[1]))
    d, back = sum(not b[0] for b in bars), sum(b[0] and b[1][1] == 0 for b in bars)
    assert all((b[1][2] == 0) == (not b[0]) for b in bars)  # every dropped answer ends at 0, and no other does
    total.append((m, d, len(bars), sum(b[1][1] == 0 for b in bars), back))
    marks = "".join(f'<i{"" if keep else " class=d"} data-p={"".join(map(str, p))}></i>' for keep, p in bars)
    html, n = re.subn(rf'(<span class="marks" data-m="{m}"[^>]*>).*?(</span>)', lambda x: x[1] + marks + x[2], html)
    assert n == 1, m
page.write_text(html, encoding="utf8", newline="\n")
print("model, dropped at the end, first answers right, at 0 after the check, of those came back")
for t in total:
    print("  ", *t)
