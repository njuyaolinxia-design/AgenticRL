"""Timber pavilion and two receding towers, in the river's Y-up coordinates."""
from math import cos, sin, tau


INK = 0x18353A
TILE = 0x284E51
CELADON = 0x769A8C
TIMBER = 0x663126
RED = 0xB33E23
BRASS = 0xEBB35C


def _roof(m, y, scale, summit):
    """Four swept eaves. Adjacent sides share an identical hip curve."""
    # Each local coordinate pair (u, v) walks along a row, then outwards
    # from the peak. On intermediate storeys a collar meets the next floor.
    rows = [0, .16, .37, .61, .83, 1] if summit else [.40, .61, .83, 1]
    for right, outward in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        def tile(u, v, lift=0):
            upturn = abs(u)**3.5 * v**2.25
            radius = 1.36 * v + .097 * upturn
            height = .81 * (1 - v)**1.92 + .305 * upturn + lift
            return (scale * radius * (u * right + outward),
                    y + scale * height,
                    scale * radius * (right - u * outward))

        for i in range(-7, 7):
            a, b = i / 7, (i + 1) / 7
            for lo, hi in zip(rows, rows[1:]):
                color = (0x345A5D, TILE)[i % 2]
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
                   TIMBER if i % 2 else 0x88513A)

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
        tip = (x * 1.025, h + .154 * scale, z * 1.025)
        for k in range(3):
            m.tri(end[k-1], end[k], tip, BRASS if k == 1 else INK)
        # Chime suspended from the underside at each corner.
        def bell(drop):
            return x * .965, h - drop * scale, z * .965
        m.rod(bell(.08), bell(.205), .01 * scale, TIMBER, n=4)
        m.rod(bell(.2), bell(.29), .026 * scale, BRASS, end=.067 * scale, n=6)
        m.rod(bell(.29), bell(.405), .01 * scale, RED, end=.023 * scale, n=4)

    if summit:
        # Lotus base, pearl and spire. A single lathed profile keeps the
        # silhouette legible even far down the river.
        def ring(h, radius):
            return [(scale * radius * cos(i * tau / 8), y + scale * h,
                     scale * radius * sin(i * tau / 8)) for i in range(8)]
        prev = ring(.71, .13)
        for h, r, color in ((.855, .143, INK), (.895, .15, BRASS),
                            (.94, .062, TILE), (1.01, .105, BRASS),
                            (1.095, .041, BRASS), (1.27, .006, INK)):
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
               rim(j, .383, -.735), rim(i, .383, -.735), BRASS)
    for side in (-1, 1):
        for offset in (.495, .61, .725):
            m.box((side * offset, y + .54, -.78), (.031, 1.04, .056), TIMBER)


def build(m, floors):
    """Make one complete asset, centred at the underside of its plinth."""
    if floors not in (1, 2, 3):
        raise ValueError("Expected one, two or three floors")
    m.box((0, .078, 0), (2.15, .156, 2.15), 0x8F8170)
    m.box((0, .181, 0), (2.25, .067, 2.25), 0xE8D7B6)
    base = .2145
    if floors == 1:
        _moon_window(m, base)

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
                # Stepped brackets carry the roof beyond the columns.
                block(x, .887, z, .16, .076, .16, BRASS)
                block(x, .946, z, .206, .086, .46, TIMBER)
                block(x, 1.013, z, .468, .085, .165, RED)
                block(x, 1.064, z, .32, .066, .54, BRASS)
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

        if not level or level == floors - 1:
            for side in (-1, 1):
                m.lantern((side * 1.094 * s, base + 1.236 * s, 1.094 * s), .84 * s)
        _roof(m, base + 1.17 * s, s, level == floors - 1)
        base += 1.70 * s
