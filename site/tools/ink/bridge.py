"""照影桥. A single span over the boat route, with a lantern on each shoulder."""
from math import cos, pi, sin, sqrt


def deck(x):
    return 5.28 - 3.75 * (x / 11) ** 2


def arch(t, lift, z):
    # Elliptical intrados. Even the recessed lower lip clears the camera.
    return ((7.68 + lift) * sin(t), (4.98 + lift) * cos(t) - .46, z)


def vault(m):
    # An odd number of voussoirs puts a single keystone over the channel.
    stone = [0xCAC5AD, 0xE0D4B7, 0xBFC0AB, 0xD0CDB9, 0xDAD1BC]
    count = 31
    for i in range(count):
        a = pi * (i / count - .5)
        b = pi * ((i + 1) / count - .5)
        # Three courses across the soffit, darker down the middle.
        for l, r, shade in [(-1, -.34, 0x817D70), (-.34, .34, 0x646764), (.34, 1, 0x827F72)]:
            m.quad(arch(a, 0, l), arch(a, 0, r), arch(b, 0, r), arch(b, 0, l),
                   shade if i % 2 else shade + 0x0A0907)
        for side in (-1, 1):
            left, right = arch(a, 0, side), arch(b, 0, side)
            x, u = left[0], right[0]
            m.quad(left, right, (u, deck(u), side), (x, deck(x), side), 0x696F68)
            # Bevel both edges and leave a thin dark mortar joint.
            key = i == count // 2
            color = 0xEEC384 if key else stone[i % len(stone)]
            z = 1.21 if key else 1.13
            section = [(0, 1), (-.035, z-.06), (.025, z), (.406, z), (.48, 1)]
            edges = [[arch(t, h, side * depth) for h, depth in section]
                     for t in (a + .002, b - .002)]
            for j, shade in enumerate([0x857D6F, 0xEDE2CA, color, 0xF0EAD5]):
                l, r = edges
                m.quad(l[j], r[j], r[j+1], l[j+1], shade)
            for p in edges:
                m.quad(*p[:4], 0x7D796B)
                m.tri(p[0], p[3], p[4], 0x7D796B)


def abutment(m, end):
    for z in (-1, 1):
        a, b = end * 7.68, end * 11
        m.quad((a, -.46, z), (b, -.46, z), (b, deck(b), z), (a, deck(a), z), 0x696F68)
        # Clip the ends of each masonry course to the arch and parapet.
        def bounds(y):
            inner = 8.05 * sqrt(1 - ((y + .46) / 5.4) ** 2)
            outer = min(11, 11 * sqrt((5.28 - y) / 3.75))
            return inner, outer

        colors = [0xA6A797, 0xBBB6A0, 0xADB1A4, 0xB6B4A2, 0x9A9F96]
        for row in range(10):
            y = -.25 + row * .49
            lo, hi = bounds(y), bounds(y + .464)
            # Stagger joints between courses. Damp stones meet the water.
            cuts = [0, .31, .68, 1] if row % 2 else [0, .19, .51, .86, 1]
            for i, (left, right) in enumerate(zip(cuts, cuts[1:])):
                color = colors[(row*2 + i) % len(colors)] if row else 0x697C70
                def point(t, limits, h):
                    return (end*(limits[0] + t*(limits[1] - limits[0])), h, z*1.012)
                m.quad(point(left, lo, y), point(right-.009, lo, y),
                       point(right-.009, hi, y+.464), point(left, hi, y+.464), color)
    # The sloping string courses at the sides enclose the flat treads.
    for i in range(32):
        x, u = end * i * 11 / 32, end * (i+1) * 11 / 32
        h = deck((u+x)/2)
        low = deck(u + (u-x)/2) if i < 31 else -.46
        m.quad((x,h,-.96), (x,h,.96), (u,h,.96), (u,h,-.96),
               0xD6C8AE if i % 2 else 0xC5C0A9)
        m.quad((u,h,-.96), (u,h,.96), (u,low,.96), (u,low,-.96), 0x837F73)


def railing(m, side):
    z = side * 1.01
    posts = [i * 1.35 for i in range(-8, 9)]
    for x in posts:
        h = deck(x)
        m.box((x,h+.18,z), (.28,.19,.29), 0xADA996)
        m.box((x,h+.54,z), (.174,.78,.189), 0xD9D1B9)
        m.box((x,h+.927,z), (.26,.084,.25), 0xF0DFC0)
        # A faceted lotus bud above the projecting cap.
        girdle = [(x+dx,h+1.045,z+dz) for dx,dz in [(-.13,0),(0,.13),(.13,0),(0,-.13)]]
        for i, p in enumerate(girdle):
            m.tri((x,h+.89,z), girdle[i-1], p, 0xBAB59B)
            m.tri((x,h+1.18,z), p, girdle[i-1], 0xEBE0C1)

    for a, b in zip(posts, posts[1:]):
        # Interpolate on the same incline so that the carved panel and
        # both rails meet even on the steeper banks.
        def at(t, y, depth):
            return (a + t*(b-a), deck(a) + t*(deck(b)-deck(a)) + y, z + depth*side)

        for bottom, top, r, color in [(-.16,.126,.155,0xBFB9A7), (.22,.314,.061,0xC3BDAB),
                                      (.71,.828,.084,0xDAD5BE)]:
            profile = [(bottom,-r), (bottom,r), (top,r), (top,-r)]
            for i, p in enumerate(profile):
                q = profile[i-1]
                m.quad(at(0,*q), at(1,*q), at(1,*p), at(0,*p), color)
        # Pierced diamond, with the sky visible through its centre.
        def diamond(t, y, depth, scale):
            return at(.5+t*scale, .51+y*scale, depth)
        shape = [(-.255,0), (0,.222), (.255,0), (0,-.222)]
        for i, p in enumerate(shape):
            q = shape[i-1]
            for d in (-.045, .045):
                m.quad(diamond(*q,d,1), diamond(*p,d,1), diamond(*p,d,.55),
                       diamond(*q,d,.55), 0xBAAD90)
            m.quad(diamond(*q,-.045,1), diamond(*p,-.045,1),
                   diamond(*p,.045,1), diamond(*q,.045,1), 0xDAD0AF)


def build(m):
    vault(m)
    for side in (-1, 1):
        abutment(m, side)
        railing(m, side)
        # Project from a post towards the arriving boat, away from the steps.
        x = side * 4.05
        y = deck(x) + .625
        m.box((x,y,1.42), (.114,.094,.88), 0x793D28)
        m.rod((x,y-.35,1.06), (x,y,1.52), .052, 0x89492A, n=4)
        m.box((x,y,1.84), (.14,.118,.056), 0xE6A948)
        m.lantern((x,y,1.65), 1.43)
