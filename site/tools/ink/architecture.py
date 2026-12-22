"""Timber pavilion and two receding towers, in the river's Y-up coordinates."""
from math import cos, sin, tau


INK = 0x18353A
TILE = 0x284E51
CELADON = 0x769A8C
TIMBER = 0x663126
RED = 0xB33E23
BRASS = 0xEBB35C


def _chime(m, corner, scale):
    """A cast bell with a dark mouth and a vermilion pendant."""
    x, h, z = corner

    def at(drop, dx=0, dz=0):
        return x * .966 + scale * dx, h - drop * scale, z * .966 + scale * dz

    # Share the edges of the flared bronze skirt instead of stacking
    # capped cylinders. A triangular cord is enough at this distance.
    m.rod(at(.078), at(.22), .012 * scale, TIMBER, n=3)
    profile = [(.21, .018), (.239, .054), (.313, .068), (.337, .084)]

    def side(j):
        a = j * tau / 5
        return [at(d, r * cos(a), r * sin(a)) for d, r in profile]

    for i in range(5):
        a, b = side(i), side(i+1)
        for k, color in enumerate((BRASS, 0xB57532, 0xFFD583)):
            m.quad(a[k], a[k+1], b[k+1], b[k], color)
        m.tri(a[-1], b[-1], at(.329), INK)
    leaf = [at(.467, .046 * cos(i*tau/4), .046 * sin(i*tau/4)) for i in range(4)]
    for i in range(4):
        m.tri(at(.328), leaf[i-1], leaf[i], RED if i % 2 else 0xDC502B)
        m.tri(leaf[i-1], leaf[i], at(.548), BRASS)


def _roof(m, y, scale, summit, kiosk):
    """Four swept eaves. Adjacent sides share an identical hip curve."""
    # Each local coordinate pair (u, v) walks along a row, then outwards
    # from the peak. On intermediate storeys a collar meets the next floor.
    rows = [0, .16, .37, .61, .83, 1] if summit else [.40, .61, .83, 1]
    bays = 7 if kiosk else 6
    for right, outward in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        def tile(u, v, lift=0):
            upturn = abs(u)**3.5 * v**2.25
            radius = 1.36 * v + .097 * upturn
            height = .81 * max(0, 1 - v)**1.92 + (.345 if summit else .294) * upturn + lift
            return (scale * radius * (u * right + outward),
                    y + scale * height,
                    scale * radius * (right - u * outward))

        for i in range(-bays, bays):
            a, b = i / bays, (i + 1) / bays
            for lo, hi in zip(rows, rows[1:]):
                # The glaze fades from blue-grey near the pearl to ink at
                # the drip edge. Keep the two halves of a slope symmetric.
                stripe = int(abs(i + .5)) % 2
                color = (0x345A5D, TILE)[stripe]
                if hi == 1:
                    color = (0x2C5053, 0x1D3C44)[stripe]
                elif hi < .4:
                    color = (0x456B68, 0x375D5E)[stripe]
                if not lo:
                    m.tri(tile(a, hi), tile(b, hi), tile(0, 0), color)
                else:
                    m.quad(tile(a, hi), tile(b, hi), tile(b, lo), tile(a, lo), color)
            # Cap, recessed lacquer fascia and the visible timber soffit.
            for d1, d2, color in ((0, -.032, CELADON), (-.032, -.105, INK)):
                m.quad(tile(a, 1, d1), tile(b, 1, d1),
                       tile(b, 1, d2), tile(a, 1, d2), color)
            m.quad(tile(a, 1, -.105), tile(b, 1, -.105),
                   tile(b, .65, -.19), tile(a, .65, -.19),
                   TIMBER if i % 2 else 0xA35435)
            if kiosk:
                # Pointed ceramic drip tiles cast a scalloped silhouette.
                m.tri(tile(a, 1, -.032), tile(b, 1, -.032),
                      tile((a+b)/2, 1.027, -.096), 0x54817D)

        # Continuous raised hip, terminated by an upturned bronze shoe.
        def ridge(v):
            x, h, z = tile(1, v, .016)
            dx, dz = right - outward, -right - outward
            return [(x + dx * w * scale, h + lift * scale, z + dz * w * scale)
                    for w, lift in ((-.038, -.047), (0, .053), (.038, -.047))]

        prev = ridge(rows[0])
        for v in rows[1:]:
            end = ridge(v)
            for k in range(3):
                m.quad(prev[k-1], prev[k], end[k], end[k-1], (INK, CELADON, TILE)[k])
            prev = end
        x, h, z = tile(1, 1)
        # A swept return at the end of the hip. Two facets of the shoe
        # pick up the sky, with a gilded tongue above a darker underside.
        neck = [(x * 1.031 + (right-outward)*w*scale, h + dh*scale,
                 z * 1.031 - (right+outward)*w*scale)
                for w, dh in ((-.024,.044), (0,.146), (.024,.044))]
        tip = (x * 1.056, h + (.235 if summit else .167) * scale, z * 1.056)
        for k in range(3):
            m.quad(end[k-1], end[k], neck[k], neck[k-1], (INK, TILE, CELADON)[k])
            m.tri(neck[k-1], neck[k], tip, BRASS if k else INK)
        if summit:
            # The smaller inward curl echoes the outer shoe.
            root = ridge(.918)[1]
            curl = (x * .96, h + .091 * scale, z * .96)
            crest = (x * .949, h + .18 * scale, z * .949)
            for k in (0, 2):
                m.tri(end[k], curl, root, TILE)
                m.tri(end[k], end[1], curl, CELADON)
            m.tri(end[1], crest, curl, BRASS)
        _chime(m, (x, h, z), scale)

    if summit:
        # Lotus base, pearl and spire. A single lathed profile keeps the
        # silhouette legible even far down the river.
        def ring(h, radius):
            return [(scale * radius * cos(i * tau / 8), y + scale * h,
                     scale * radius * sin(i * tau / 8)) for i in range(8)]
        prev = ring(.71, .13)
        for h, r, color in ((.833, .163, INK), (.878, .173, BRASS),
                            (.931, .058, TILE), (1.01, .108, 0xC37A31),
                            (1.095, .041, 0xFFD580), (1.27, .006, INK)):
            end = ring(h, r)
            for i in range(8):
                m.quad(prev[i-1], prev[i], end[i], end[i-1], color)
            prev = end


def _moon_window(m, y):
    """Circular opening in the back screen of the open ferry pavilion."""
    def rim(i, radius, z):
        a = tau * i / 20
        return (radius * cos(a), y + .535 + radius * sin(a), z)

    def edge(i):
        a = tau * i / 20
        radius = 1 / max(abs(cos(a)) / .83, abs(sin(a)) / .516)
        return rim(i, radius, -.78)

    for i in range(20):
        j = (i + 1) % 20
        m.quad(edge(i), edge(j), rim(j, .451, -.78), rim(i, .451, -.78), 0xFFCF87)
        m.quad(rim(i, .451, -.78), rim(j, .451, -.78),
               rim(j, .395, -.735), rim(i, .395, -.735), TIMBER)
        m.quad(rim(i, .395, -.735), rim(j, .395, -.735),
               rim(j, .371, -.735), rim(i, .371, -.735), BRASS)
    for side in (-1, 1):
        for offset in (.495, .61, .725):
            m.box((side * offset, y + .54, -.78), (.031, 1.04, .056), TIMBER)


def _gong(m, center, scale, along_x, color):
    """A bow-shaped timber arm with rising ends and gold end grain."""
    x, y, z = center
    previous = None
    for length, rise, width in ((-.26,.052,.072), (-.115,0,.092),
                                (.115,0,.092), (.26,.052,.072)):
        def at(w, h):
            dx, dz = (length, w) if along_x else (w, length)
            return x + dx*scale, y + (h+rise)*scale, z + dz*scale

        section = [at(-width,-.045), at(width,-.045), at(width,.046), at(-width,.046)]
        if previous is None:
            m.quad(*section, BRASS)
        else:
            for j in range(4):
                m.quad(previous[j-1], previous[j], section[j], section[j-1],
                       TIMBER if j == 1 else color)
        previous = section
    m.quad(*previous, BRASS)


def _painted_lintels(m, base):
    """Blue-green lintels and paired cloud spandrels on the open pavilion."""
    for right, outward in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        def at(u, h, d):
            return (u*right + d*outward, base+h, d*right - u*outward)

        m.box(at(0, .983, .84), (1.64, .138, .096) if right else (.096, .138, 1.64), TILE)
        m.box(at(0, .921, .84), (1.52, .027, .106) if right else (.106, .027, 1.52), BRASS)
        for s in (-1, 1):
            # A central lozenge flanked by gold strokes. Offset the paint
            # from the beam face so it survives glTF coordinate rounding.
            m.tri(at(0,1.041,.893), at(s*.167,.983,.893), at(0,.939,.893), BRASS)
            m.tri(at(s*.192,.985,.893), at(s*.56,.94,.893),
                  at(s*.56,1.028,.893), CELADON)
            # Recessed carved sparrow braces under the lintel. The curve
            # broadens at the post and stops clear of the moon opening.
            curve = [(.397,.915), (.56,.863), (.702,.786), (.793,.669)]
            for (u, h), (v, k) in zip(curve, curve[1:]):
                for d in (.802, .878):
                    if h == .915:
                        m.tri(at(s*u,h,d), at(s*v,h,d), at(s*v,k,d), RED)
                    else:
                        m.quad(at(s*u,.915,d), at(s*v,.915,d),
                               at(s*v,k,d), at(s*u,h,d), RED)
                m.quad(at(s*u,h,.802), at(s*v,k,.802),
                       at(s*v,k,.878), at(s*u,h,.878), TIMBER)


def build(m, floors):
    """Make one complete asset, centred at the underside of its plinth."""
    if floors not in (1, 2, 3):
        raise ValueError("Expected one, two or three floors")
    m.box((0, .078, 0), (2.15, .156, 2.15), 0x8F8170)
    m.box((0, .181, 0), (2.25, .067, 2.25), 0xE8D7B6)
    base = .2145
    if floors == 1:
        _moon_window(m, base)
        _painted_lintels(m, base)

    for level in range(floors):
        s = 1 - .09 * level

        def block(x, h, z, width, height, depth, color):
            m.box((s * x, base + s * h, s * z),
                  (s * width, s * height, s * depth), color)

        if level:
            block(0, -.19, 0, 1.46, .265, 1.46, TIMBER)
            block(0, -.073, 0, 2.03, .092, 2.03, RED)
            block(0, -.024, 0, 2.11, .048, 2.11, BRASS)

        # A more open ground floor at the landing, lit study rooms above
        # the river at the library and belvedere.
        if floors > 1:
            block(0, .52, 0, 1.29, 1.04, 1.29, 0xFFCA76 if level else 0xFFE1A4)
            # Keep the end mullions inside the footprint of the lantern
            # box so the side of a through-tenon cannot mask a whole window.
            for k in range(-3, 4):
                w = .044 if k % 3 else .075
                block(k * .194, .515, 0, w, 1.03, 1.323, TIMBER)
                block(0, .515, k * .194, 1.323, 1.03, w, TIMBER)
            for h in (.345, .803, .925):
                block(0, h, 0, 1.349, .039, 1.349, TIMBER)

        for sx in (-1, 1):
            for sz in (-1, 1):
                x, z = sx * .84, sz * .84
                block(x, .065, z, .176, .13, .176, 0xAC9677)
                block(x, .548, z, .115, .862, .115, RED)
                block(x, .155, z, .137, .056, .137, BRASS)
                if floors == 1:
                    block(x, .681, z, .137, .031, .137, BRASS)
                # Interlocking arms cross above a square bearing block.
                block(x, .887, z, .16, .076, .16, BRASS)
                _gong(m, (s*x, base+.94*s, s*z), s, False, 0x34736F)
                _gong(m, (s*x, base+1.007*s, s*z), s, True, RED)
                block(x, 1.064, z, .294, .066, .48, TIMBER)
        block(0, 1.096, 0, 2.065, .109, 2.065, TIMBER)
        block(0, 1.163, 0, 2.159, .041, 2.159, BRASS)
        block(0, 1.196, 0, 2.058, .036, 2.058, TILE)

        for axis in (0, 1):
            def rail(x, h, z, width, height, depth, color):
                if axis:
                    block(z, h, x, depth, height, width, color)
                else:
                    block(x, h, z, width, height, depth, color)
            for side in (-1, 1):
                if floors == 1 and side < 0 and not axis:
                    continue  # rear moon screen
                # Break the balustrade at the doors at ground level.
                door = level == 0 and side > 0
                spans = [(-.61, .49), (.61, .49)] if door else [(0, 1.71)]
                for center, length in spans:
                    rail(center, .09, side * .869, length, .094, .077, TIMBER)
                    rail(center, .351, side * .869, length, .053, .085, RED)
                    rail(center, .386, side * .869, length, .019, .096, BRASS)
                for i in (-3, -2, -1, 0, 1, 2, 3):
                    if door and abs(i) < 2:
                        continue
                    post = .074 if not i or (door and abs(i) == 2) else .04
                    rail(i * .19, .224, side * .869, post, .232, .05, RED)
                    if floors == 1 and door and abs(i) == 2:
                        rail(i * .19, .411, side * .869, .087, .05, .087, TIMBER)
                        rail(i * .19, .447, side * .869, .068, .023, .068, BRASS)

        if not level or level == floors - 1:
            for side in (-1, 1):
                m.lantern((side * 1.094 * s, base + 1.236 * s, 1.094 * s), .84 * s)
        _roof(m, base + 1.17 * s, s, level == floors - 1, floors == 1)
        base += 1.70 * s
