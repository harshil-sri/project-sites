"""Original 3D model of a right knee, written as distance functions and exported for the page.

Run from the repo root:  python sites/knee/build/knee.py
Needs numpy and torch. Writes sites/knee/data/knee.bin (gzip): surfaces plus a small volume for cut faces.
Units are roughly centimetres. x: medial is +, lateral is -. y: up. z: towards the front.
No scan, dataset or third-party model was used. Proportions are illustrative, not measured.
"""
import gzip, json, os, struct
import numpy as np
import torch

DEV = 'cuda' if torch.cuda.is_available() else 'cpu'
T = lambda *v: torch.tensor(v, dtype=torch.float32, device=DEV)


# ---------- building blocks ----------
def ell(p, c, r):
    q = p - T(*c); r = T(*r)
    k0 = (q / r).norm(dim=-1); k1 = (q / (r * r)).norm(dim=-1)
    return k0 * (k0 - 1) / k1.clamp_min(1e-4)

def cone(p, a, b, ra, rb):
    a, b = T(*a), T(*b); pa, ba = p - a, b - a
    h = ((pa * ba).sum(-1) / (ba * ba).sum()).clamp(0, 1)
    return (pa - h[..., None] * ba).norm(dim=-1) - (ra + (rb - ra) * h)

def smin(a, b, k):
    h = (k - (a - b).abs()).clamp_min(0) / k
    return torch.minimum(a, b) - h * h * k * .25

def smax(a, b, k): return -smin(-a, -b, k)

def many(k, *ds):
    d = ds[0]
    for e in ds[1:]: d = smin(d, e, k)
    return d

def lerp1(y, ys, vs):
    """Smooth curve through points, as a function of height."""
    ys, vs = T(*ys), T(*vs); out = torch.full_like(y, float(vs[0]))
    for i in range(len(ys) - 1):
        t = ((y - ys[i]) / (ys[i + 1] - ys[i])).clamp(0, 1); t = t * t * (3 - 2 * t)
        out = out + t * (vs[i + 1] - vs[i])
    return out

def ribbon(p, ys, xs, zs, wx, wz, y0, y1, turn=0., r=.1):
    """Flat band that follows a curve in height. wx and wz are half widths, also curves."""
    x, y, z = p.unbind(-1)
    dx, dz = x - lerp1(y, ys, xs), z - lerp1(y, ys, zs)
    c, s = np.cos(turn), np.sin(turn); dx, dz = c * dx + s * dz, -s * dx + c * dz
    qx, qz = dx.abs() - (lerp1(y, ys, wx) - r), dz.abs() - (lerp1(y, ys, wz) - r)
    d = torch.sqrt(qx.clamp_min(0) ** 2 + qz.clamp_min(0) ** 2) + torch.maximum(qx, qz).clamp_max(0) - r
    return smax(d * .85, torch.maximum(y - y1, y0 - y), .15)


# ---------- bones ----------
def femur(p):
    x, y, z = p.unbind(-1)
    d = cone(p, (-1.75, 19, .1), (-.35, 7.2, -.1), 1.42, 1.55)
    d = smin(d, cone(p, (-.3, 7.4, -.1), (0, 3.6, -.35), 1.45, 2.35), 1.6)
    d = many(1.1, d, ell(p, (2.0, 3.0, -.5), (1.75, 2.3, 2.1)), ell(p, (-2.05, 3.0, -.4), (1.7, 2.2, 2.1)))
    med = smin(ell(p, (2.25, 1.98, -2.0), (1.3, 2.0, 1.95)), ell(p, (2.1, 2.1, -.1), (1.5, 2.1, 2.7)), .7)
    lat = smin(ell(p, (-2.3, 2.02, -1.8), (1.3, 1.98, 1.95)), ell(p, (-2.1, 2.12, .1), (1.6, 2.12, 2.75)), .7)
    d = many(.75, d, med, lat)
    d = many(.8, d, ell(p, (1.25, 3.5, 1.35), (1.25, 2.0, 1.25)), ell(p, (-1.4, 3.8, 1.55), (1.35, 2.2, 1.4)))
    d = many(.55, d, ell(p, (3.45, 3.1, -.9), (.62, .85, .85)), ell(p, (-3.45, 2.9, -.8), (.55, .75, .75)), ell(p, (2.95, 4.75, -1.0), (.5, .7, .6)))
    d = smax(d, -cone(p, (0, 6.6, 4.35), (0, .4, 3.7), 1.15, 1.2), .8)                 # groove for the kneecap
    d = smax(d, -smin(cone(p, (.02, -.5, .5), (.02, 1.25, -3.6), .82, 1.0), cone(p, (.02, -1.2, .4), (.02, -.4, -4.2), .85, 1.0), .5), .4)  # notch
    d = smax(d, -ell(p, (0, 4.6, -3.1), (1.6, 1.7, 1.15)), .9)                          # flat area at the back
    return d

def tibia(p):
    f = femur(p)
    d = many(.9, ell(p, (1.95, -1.75, -.35), (2.0, 1.3, 2.55)), ell(p, (-1.95, -1.75, -.35), (2.0, 1.3, 2.4)))
    d = smin(d, ell(p, (0, -2.0, .2), (2.6, 1.4, 2.3)), .7)
    d = smin(d, cone(p, (0, -2.7, -.25), (.1, -6.6, -.05), 2.35, 1.45), 1.5)
    d = smin(d, cone(p, (.1, -6.2, -.1), (0, -19, -.3), 1.35, 1.12), 1.2)
    d = smin(d, cone(p, (.2, -5.4, 1.05), (.25, -19, .55), .55, .4), 1.0)               # shin edge
    d = smin(d, ell(p, (0, -4.55, 1.75), (.95, 1.35, .75)), .7)                         # tendon bump
    y = p[..., 1]
    d = smax(d, y + .52, .5)
    d = smax(d, -(f - .5), .3)
    d = many(.4, d, cone(p, (.42, -1.0, -.35), (.36, -.2, -.35), .5, .16), cone(p, (-.42, -1.0, -.5), (-.36, -.28, -.5), .5, .16))
    return d

def fibula(p):
    d = smin(ell(p, (-3.05, -3.35, -1.75), (.85, .95, .9)), ell(p, (-3.2, -2.65, -2.0), (.38, .55, .4)), .5)
    d = smin(d, cone(p, (-3.05, -3.9, -1.75), (-2.95, -6.6, -1.6), .55, .5), .9)
    return smin(d, cone(p, (-2.95, -6.4, -1.6), (-2.7, -19, -1.3), .5, .55), .5)

def patella(p):
    x, y, z = p.unbind(-1)
    d = many(.9, ell(p, (0, 4.15, 4.0), (2.2, 1.35, .95)), ell(p, (0, 3.1, 4.05), (1.75, 1.45, .92)), ell(p, (.02, 1.95, 4.0), (.72, 1.0, .55)))
    d = d + .035 * torch.sin(2.3 * x + .6) * torch.sin(2.7 * y + .4)
    d = smax(d, z - 4.78 + .1 * x * x, .5)
    d = smax(d, -(z - 3.15 - .16 * x.abs() * 1.6), .5)                                  # two facets at the back
    return smax(d, -(femur(p) - .5), .3)

BONES = dict(femur=femur, tibia=tibia, fibula=fibula, patella=patella)


# ---------- soft parts ----------
def cart(side):
    def f(p):
        x, y, z = p.unbind(-1); s = side * x
        fem = smax(femur(p) - .2, y - (1.35 + .28 * (z.abs() - .5).clamp_min(0)), .3)
        fem = smax(fem, .85 - s, .25)
        tib = smax(tibia(p) - .17, -(y + 1.12), .2)
        tib = smax(smax(tib, .72 - s, .25), s - 3.45, .4)
        return torch.minimum(fem, tib)
    return f

def cart_pf(p):
    x, y, z = p.unbind(-1)
    tro = smax(smax(femur(p) - .18, 1.7 - y - .15 * z, .3), smax(1.2 - z, y - 5.3, .3), .3)
    pat = smax(patella(p) - .17, z - 3.75, .2)
    return torch.minimum(tro, pat)

def meniscus(side):
    def f(p):
        x, y, z = p.unbind(-1); s = side * x
        cx, cz, rx, rz, w = (1.95, -.45, 1.72, 2.25, .92) if side > 0 else (1.95, -.4, 1.68, 1.95, 1.05)
        u, v = (s - cx) / rx, (z - cz) / rz
        rad = torch.sqrt(u * u + v * v + 1e-6); mean = (rx + rz) / 2
        bulge = .16 * (1 - ((y + .28) / .42) ** 2).clamp(-2, 1)
        ring = torch.maximum((rad - 1.0) * mean * .8 - bulge, (1.0 - w / mean - rad) * mean * .8)
        gap = .62 - .1 * rad
        ring = smax(ring, (torch.cos(torch.atan2(v, -u)) - gap) * rad * mean * .7, .25)   # open towards the middle
        d = smax(ring, -(femur(p) - .16), .18)
        d = smax(d, -(tibia(p) - .12), .18)
        return smax(smax(d, y - .16, .22), -(y + 1.0), .2)
    return f

def acl(p):
    d = smin(cone(p, (-.62, 1.75, -2.15), (.0, .35, -.65), .52, .36), cone(p, (.0, .35, -.65), (.32, -.68, .75), .36, .52), .5)
    return smax(d, -(femur(p) + .06), .1)

def pcl(p):
    d = smin(cone(p, (.72, 1.35, -.55), (.32, .3, -1.9), .5, .4), cone(p, (.32, .3, -1.9), (.0, -1.5, -2.9), .4, .45), .5)
    return smax(d, -(femur(p) + .06), .1)

def wrap(p, base, zc, w, y0, y1, t):
    """A band laid on the bone: a thin shell of the bone surface, trimmed to a strip and thinned at both ends."""
    x, y, z = p.unbind(-1)
    end = (torch.minimum(y1 - y, y - y0) / 1.1).clamp(0, 1); th = t * end * (2 - end)
    return smax((base - th * .9).abs() - th, z.sub(zc).abs() - w, .12)

def mcl(p):
    x, y, z = p.unbind(-1)
    hull = smin(femur(p), tibia(p), 3.4)
    d = wrap(p, hull, lerp1(y, (-6.6, -3.5, -.5, 3.3), (.75, .2, -.35, -.9)), lerp1(y, (-6.6, -3, 0, 2.4, 3.4), (.55, .72, .8, .72, .45)), -6.7, 3.7, .13)
    return smax(d, .9 - x, .1)

def lcl(p):
    return many(.3, cone(p, (-3.72, 2.95, -.85), (-3.92, .4, -1.2), .27, .22), cone(p, (-3.92, .4, -1.2), (-3.35, -2.85, -1.85), .22, .27))

def ptendon(p):
    y = p[..., 1]; end = (torch.minimum(3.0 - y, y + 5.4) / 1.3).clamp(0, 1)
    d = ribbon(p, (-5.4, -4.2, -1.5, 1.2, 3.0), (.05, .05, .02, 0, 0), (1.9, 2.5, 3.28, 4.3, 4.1), (.6, .9, .98, 1.1, 1.3), (.24, .24, .24, .24, .2), -5.4, 3.0)
    return d + .16 * (1 - end) ** 2

def qtendon(p):
    y = p[..., 1]; end = ((y - 3.9) / 1.4).clamp(0, 1)
    d = ribbon(p, (3.9, 5.2, 8.5, 12, 19), (0, 0, -.25, -.65, -1.4), (4.05, 4.35, 3.35, 2.85, 2.75), (1.7, 1.5, 1.25, 1.7, 2.4), (.24, .3, .45, .72, 1.05), 3.9, 19, r=.2)
    return d + .16 * (1 - end) ** 2


# ---------- findings that are not a normal part ----------
def effusion(p):
    x, y, z = p.unbind(-1)
    d = many(1.9, ell(p, (-.1, 6.5, 2.3), (2.0, 1.75, .85)), cone(p, (2.0, 5.6, 2.0), (3.05, 2.5, 1.95), .62, .62), cone(p, (-2.1, 5.6, 2.1), (-3.15, 2.5, 2.05), .62, .62))
    d = smax(d, -(femur(p) - .04), .2)
    d = smax(d, -(patella(p) - .05), .2)
    return smax(d, -(qtendon(p) - .03), .15)

def synovitis(p):
    x, y, z = p.unbind(-1)
    lump = .13 * torch.sin(3.1 * x + 1.3) * torch.sin(3.4 * y) * torch.sin(3.0 * z + .7)
    d = many(.8, ell(p, (3.0, 1.6, 1.7), (.75, 1.5, 1.35)), ell(p, (-3.1, 1.6, 1.7), (.75, 1.5, 1.35)), ell(p, (0, .55, 3.0), (2.3, .75, .85)))
    d = smax(d + lump, -(femur(p) - .24), .2)
    return smax(smax(d, -(patella(p) - .05), .2), -(ptendon(p) - .03), .15)

def baker(p):
    d = smin(ell(p, (1.75, .1, -5.1), (1.15, 1.95, .95)), cone(p, (1.7, 1.0, -4.5), (1.2, 1.7, -3.7), .5, .3), .6)
    return smax(d, -(femur(p) - .05), .1)

def contusion(p):
    x, y, z = p.unbind(-1)
    lump = .22 * torch.sin(2.3 * x + .4) * torch.sin(2.6 * y + 1.) * torch.sin(2.2 * z)
    a = smax(ell(p, (-2.4, 1.6, 1.2), (1.5, 1.45, 1.6)) + lump, femur(p) - .035, .05)
    b = smax(ell(p, (-2.4, -1.7, -1.6), (1.45, .95, 1.25)) + lump, tibia(p) - .035, .05)
    return torch.minimum(a, b)

def fracture(p):
    x, y, z = p.unbind(-1)
    s = ((y * .62 + .3) % 1.0 - .5).abs() * 4 - 1                                        # a jagged line, not a wave
    path = x + 1.0 - .5 * (y + .7) + .17 * s + .1 * torch.sin(2.1 * z)
    d = torch.maximum(path.abs() * .8 - .085, y + .5)
    d = torch.maximum(d, -(y + 5.1))
    t = tibia(p)
    return torch.maximum(torch.maximum(d, (t + .12).abs() - .17), -.9 - z)

SOFT = dict(acl=acl, pcl=pcl, mcl=mcl, lcl=lcl, mmen=meniscus(1), lmen=meniscus(-1), moa=cart(1), loa=cart(-1), pfoa=cart_pf,
            ptendon=ptendon, qtendon=qtendon, effusion=effusion, synovitis=synovitis, baker=baker, contusion=contusion, fracture=fracture)


def leg(p):
    """Outside of the leg, used only for cut faces."""
    x, y, z = p.unbind(-1)
    cx = lerp1(y, (-13, -5, 1, 7, 14), (-.2, -.15, 0, -.3, -.8)); cz = lerp1(y, (-13, -6, 1, 7, 14), (-2.0, -1.1, .1, 0, -.1))
    rx = lerp1(y, (-13, -6, -1, 3, 8, 14), (4.9, 5.1, 5.35, 5.5, 6.0, 7.0)); rz = lerp1(y, (-13, -6, -1, 3, 8, 14), (5.0, 4.95, 5.15, 5.75, 5.9, 6.9))
    u, v = (x - cx) / rx, (z - cz) / rz
    r = (u.abs() ** 2.3 + v.abs() ** 2.3 + 1e-6) ** (1 / 2.3)
    return (r - 1) * (rx + rz) / 2 * .9


# ---------- surfaces ----------
BOX = np.array([[-7.2, -13.2, -7.4], [7.2, 13.2, 7.0]])

@torch.no_grad()
def grid(f, lo, hi, h):
    n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [torch.arange(k, device=DEV, dtype=torch.float32) * h + float(l) for k, l in zip(n, lo)]
    out = []
    for xs in ax[0].split(24):
        g = torch.stack(torch.meshgrid(xs, ax[1], ax[2], indexing='ij'), -1); out.append(f(g).cpu())
    return torch.cat(out).numpy(), n

@torch.no_grad()
def grad(f, v, e=2e-2):
    v = torch.tensor(v, dtype=torch.float32, device=DEV); g = torch.zeros_like(v)
    for i in range(3):
        o = torch.zeros(3, device=DEV); o[i] = e; g[:, i] = (f(v + o) - f(v - o)) / (2 * e)
    return g.cpu().numpy(), f(v).cpu().numpy()

def surface(f, h):
    """Surface nets: one vertex per crossing cell, then pulled on to the true surface."""
    c, n = grid(f, BOX[0], BOX[1], .35); m = np.argwhere(c < .45)
    lo, hi = BOX[0] + m.min(0) * .35 - 2 * h, BOX[0] + m.max(0) * .35 + 2 * h
    lo[1], hi[1] = max(lo[1], -13.2), min(hi[1], 13.2)
    d, n = grid(f, lo, hi, h); s = d < 0
    k = tuple(np.array(d.shape) - 1); cnt = np.zeros(k, np.int8); acc = np.zeros(k + (3,), np.float32); ne = np.zeros(k, np.int8)
    cor = [(a, b, c_) for a in (0, 1) for b in (0, 1) for c_ in (0, 1)]
    sl = lambda o: tuple(slice(o[i], d.shape[i] - 1 + o[i]) for i in range(3))
    for a in cor:
        for ax_ in range(3):
            if a[ax_]: continue
            b = list(a); b[ax_] = 1
            da, db = d[sl(a)], d[sl(b)]; x = (da < 0) != (db < 0)
            t = np.where(x, da / np.where(x, da - db, 1), 0)
            for j in range(3): acc[..., j] += x * (a[j] + (t if j == ax_ else 0))
            ne += x
    act = ne > 0; idx = -np.ones(k, np.int64); idx[act] = np.arange(act.sum())
    cell = np.argwhere(act); v = lo + (cell + acc[act] / ne[act][:, None]) * h
    quads = []
    for ax_ in range(3):
        u, w = (ax_ + 1) % 3, (ax_ + 2) % 3
        a = [slice(None)] * 3; b = [slice(None)] * 3; a[ax_] = slice(0, -1); b[ax_] = slice(1, None)
        x = s[tuple(a)] != s[tuple(b)]; e = np.argwhere(x)
        e = e[(e[:, u] > 0) & (e[:, w] > 0) & (e[:, u] < k[u]) & (e[:, w] < k[w])]
        inside = s[tuple(e.T)]
        q = []
        for du, dw in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
            c_ = e.copy(); c_[:, u] += du; c_[:, w] += dw; q.append(idx[tuple(c_.T)])
        q = np.stack(q, 1); q[~inside] = q[~inside][:, ::-1]; quads.append(q)
    q = np.concatenate(quads); q = q[(q >= 0).all(1)]
    ends = (np.abs(np.abs(v[:, 1]) - 13.2) < 1.5 * h)
    for _ in range(3):
        g, val = grad(f, v); step = np.clip(val / np.maximum((g * g).sum(1), .2), -h, h)[:, None] * g; step[ends] = 0; v = v - step
    g, _ = grad(f, v, 3e-2); nrm = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)
    # order vertices along the triangle list so the file packs well
    tri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]], 1).reshape(-1, 3)
    return v, nrm, tri


def main():
    here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'data'); os.makedirs(out, exist_ok=True)
    size = dict(femur=.21, tibia=.21, fibula=.18, patella=.17, qtendon=.17, ptendon=.15, effusion=.2, synovitis=.19, baker=.19, contusion=.15, fracture=.12,
                mcl=.15, lcl=.13, acl=.13, pcl=.13, mmen=.13, lmen=.13, moa=.15, loa=.15, pfoa=.15)
    V, N, I, parts, base = [], [], [], [], 0
    for kind, group in (('bone', BONES), ('soft', SOFT)):
        for name, f in group.items():
            v, n, t = surface(f, size[name])
            parts.append(dict(name=name, kind=kind, start=sum(len(i) for i in I) * 3, count=len(t) * 3, mid=[round(float(a), 2) for a in (v.min(0) + v.max(0)) / 2]))
            V.append(v); N.append(n); I.append(t + base); base += len(v)
            print(f'{name:10s} {len(v):6d} points {len(t):6d} triangles')
    V, N, I = np.concatenate(V), np.concatenate(N), np.concatenate(I)
    pos = np.round(V / 13.5 * 32767).astype('<i2'); pos = np.concatenate([pos, np.zeros((len(pos), 1), '<i2')], 1)
    nrm = np.round(N * 127).astype('i1'); nrm = np.concatenate([nrm, np.zeros((len(nrm), 1), 'i1')], 1)
    # volume for the cut faces: four distances per cell, clipped to a narrow band
    lo, hi, h = np.array([-6.9, -13.0, -7.2]), np.array([6.9, 13.0, 6.6]), .2
    bone = lambda p: torch.minimum(torch.minimum(femur(p), tibia(p)), torch.minimum(fibula(p), patella(p)))
    soft = lambda p: torch.stack([SOFT[k](p) for k in ('acl', 'pcl', 'mcl', 'lcl', 'mmen', 'lmen', 'ptendon', 'qtendon')]).amin(0)
    gris = lambda p: torch.stack([SOFT[k](p) for k in ('moa', 'loa', 'pfoa')]).amin(0)
    vol = []
    for f, band in ((bone, .8), (soft, .5), (gris, .5), (leg, 1.6)):
        d, n = grid(f, lo, hi, h); vol.append(np.clip(np.round((d / band * .5 + .5) * 255), 0, 255).astype('u1'))
    vol = np.stack(vol, -1).transpose(2, 1, 0, 3)                                        # z, y, x order for the texture
    head = dict(scale=13.5, points=len(V), indices=I.size, parts=parts, vol=dict(size=[int(a) for a in n], lo=lo.tolist(), step=h, bands=[.8, .5, .5, 1.6]))
    hb = json.dumps(head, separators=(',', ':')).encode(); hb += b' ' * (-len(hb) % 4)
    # plain differences pack far better than raw values
    raw = b''.join([struct.pack('<I', len(hb)), hb, np.diff(pos, axis=0, prepend=np.zeros((1, 4), '<i2')).astype('<i2').tobytes(), np.diff(nrm.astype('i2'), axis=0, prepend=0).astype('i1').tobytes(),
                    np.diff(I.reshape(-1), prepend=0).astype('<i4').tobytes(), np.diff(vol.astype('i2'), axis=2, prepend=0).astype('u1').tobytes()])
    path = os.path.join(out, 'knee.bin')
    with open(path, 'wb') as fh: fh.write(gzip.compress(raw, 9, mtime=0))
    print('points', len(V), 'triangles', I.size // 3, 'volume', n, 'raw kB', len(raw) // 1024, 'file kB', os.path.getsize(path) // 1024)

if __name__ == '__main__':
    main()
