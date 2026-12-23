// The project's own label rules (tools/weak_labels.py), ported. Same patterns, same order, same part scores.
// read() also returns which words fired, so the page can underline them.
(function () {
'use strict';
window.KneeRules = function (data) {
  const X = {}; for (const k in data.rules) X[k] = new RegExp(data.rules[k], 'iu');
  const has = (k, s) => X[k].test(s), max = Math.max;
  const split = t => t.toLowerCase().split(/[\n.?!;•\t]+/u).map(s => s.trim()).filter(Boolean);
  function read(text) {
    const L = {}; data.labels.forEach(l => L[l] = 0); const S = split(text), why = [];
    const note = (s, find, kind, keys, value) => why.push({ sentence: s, find, kind, keys, value });
    let mm = 0, lm = 0;
    for (const s of S) if (has('MENISCUS_KW', s) && has('MENISCUS_PATHOLOGY', s)) {
      if (has('MENISCUS_NEG', s)) { note(s, ['Medial Meniscus', 'Lateral Meniscus'], 'no', ['MENISCUS_KW', 'MENISCUS_PATHOLOGY', 'MENISCUS_NEG'], 0); continue; }
      const m = has('MEDIAL_RE', s), l = has('LATERAL_RE', s);
      if (m && !l) mm = 1; else if (l && !m) lm = 1; else if (m && l) { mm = 1; lm = 1; } else { mm = max(mm, .5); lm = max(lm, .5); }
      note(s, m && !l ? ['Medial Meniscus'] : l && !m ? ['Lateral Meniscus'] : ['Medial Meniscus', 'Lateral Meniscus'], m || l ? 'yes' : 'side', ['MENISCUS_KW', 'MENISCUS_PATHOLOGY', 'MEDIAL_RE', 'LATERAL_RE'], m || l ? 1 : .5);
    }
    L['Medial Meniscus'] = mm; L['Lateral Meniscus'] = lm;
    let mo = 0, lo = 0, pf = 0;
    if (has('TRICOMPARTMENTAL_RE', text)) { mo = lo = pf = .9; note(null, ['Medial OA', 'Lateral OA', 'PF OA'], 'yes', ['TRICOMPARTMENTAL_RE'], .9); }
    for (const s of S) if (has('OA_KW', s)) {
      if (has('OA_NEG', s)) { note(s, ['Medial OA', 'Lateral OA', 'PF OA'], 'no', ['OA_KW', 'OA_NEG'], 0); continue; }
      const m = has('MEDIAL_RE', s), l = has('LATERAL_RE', s), p = has('PF_RE', s), f = [];
      if (p) { pf = max(pf, 1); f.push('PF OA'); }
      if (m && !l) { mo = max(mo, 1); f.push('Medial OA'); } else if (l && !m) { lo = max(lo, 1); f.push('Lateral OA'); }
      else if (m && l) { mo = max(mo, 1); lo = max(lo, 1); f.push('Medial OA', 'Lateral OA'); } else if (!p) { mo = max(mo, .5); lo = max(lo, .5); f.push('Medial OA', 'Lateral OA'); }
      note(s, f, m || l || p ? 'yes' : 'side', ['OA_KW', 'MEDIAL_RE', 'LATERAL_RE', 'PF_RE'], m || l || p ? 1 : .5);
    }
    L['Medial OA'] = mo; L['Lateral OA'] = lo; L['PF OA'] = pf;
    const pair = (label, kw, tear, neg) => { for (const s of S) if (has(kw, s) && (!tear || has(tear, s))) { const keys = [kw, tear, neg].filter(Boolean); if (!has(neg, s)) { L[label] = 1; note(s, [label], 'yes', keys.slice(0, -1), 1); break; } note(s, [label], 'no', keys, 0); } };
    pair('ACL', 'ACL_KW', 'ACL_TEAR', 'ACL_NEG'); pair('MCL', 'MCL_KW', 'MCL_TEAR', 'MCL_NEG');
    let e = 0;
    for (const s of S) if (has('EFFUSION_KW', s)) {
      if (has('EFFUSION_NEG', s)) { note(s, ['Effusion'], 'no', ['EFFUSION_KW', 'EFFUSION_NEG'], 0); continue; }
      const big = has('EFFUSION_MODERATE_OR_HIGH', s), small = has('EFFUSION_MILD_OR_SMALL', s), v = big ? 1 : small ? .6 : .8; e = max(e, v);
      note(s, ['Effusion'], big ? 'yes' : 'size', ['EFFUSION_KW', big ? 'EFFUSION_MODERATE_OR_HIGH' : 'EFFUSION_MILD_OR_SMALL'], v);
    }
    L.Effusion = e;
    let y = 0;
    for (const s of S) if (has('SYNOVITIS_DIRECT', s)) { if (!has('SYNOVITIS_NEG', s)) { y = max(y, 1); note(s, ['Synovitis'], 'yes', ['SYNOVITIS_DIRECT'], 1); } else note(s, ['Synovitis'], 'no', ['SYNOVITIS_DIRECT', 'SYNOVITIS_NEG'], 0); }
      else if (has('SYNOVITIS_INDIRECT', s)) { y = max(y, .6); note(s, ['Synovitis'], 'hint', ['SYNOVITIS_INDIRECT'], .6); }
    L.Synovitis = y;
    pair("Baker's", 'BAKER_KW', null, 'BAKER_NEG'); pair('Contusion', 'CONTUSION_KW', null, 'CONTUSION_NEG'); pair('Fracture', 'FRACTURE_KW', null, 'FRACTURE_NEG');
    return { labels: L, why };
  }
  // where a pattern matched in the visitor's own text: [start, end, is it a "no" word]
  function spans(text, why) {
    const out = [];
    for (const w of why) for (const k of w.keys) { const g = new RegExp(X[k].source, 'giu'); let m; while ((m = g.exec(text))) { if (!m[0].trim()) { g.lastIndex++; continue; } let a = m.index, b = a + m[0].length;
      while (a > 0 && /[\p{L}\p{N}_]/u.test(text[a - 1])) a--; while (b < text.length && /[\p{L}\p{N}_]/u.test(text[b])) b++;
      if (w.sentence && !w.sentence.includes(text.slice(a, b).toLowerCase().trim())) continue; out.push([a, b, /_NEG$/.test(k)]); } }
    return out;
  }
  return { labels: data.labels, read, spans };
};
})();
