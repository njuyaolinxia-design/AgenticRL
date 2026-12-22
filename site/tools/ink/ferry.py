"""A covered river ferry. The animated figure is built in puntsman.js."""
from math import pi, cos, sin, tau

WOOD = 0x78432b
DARK = 0x412521
BRASS = 0xf1b960
GILT = 0xffdf91
SILK = 0xb12517


def hull(m):
    # Narrow bow, fuller stern. The curved gunwale rises above both decks.
    def edge(t, side, height):
        w = .13 + .64*(1-t*t) + .044*t
        return (side*w*(1+.19*height), .105+.46*height+.43*t**4-.066*t, 2.83*t)

    boards = [(-.65,.03,0x30282a),(.03,.39,WOOD),(.39,.69,0xbb7040),
              (.69,.78,BRASS),(.78,.94,0x532420),(.94,1,0xe39c4d)]
    for i in range(26):
        a,b = i/13-1, (i+1)/13-1
        for s in (-1,1):
            def strip(low,high,col):
                m.quad(edge(a,s,low),edge(b,s,low),edge(b,s,high),edge(a,s,high),col)
            for lo,hi,col in boards:
                strip(lo,hi,col)
            m.quad(edge(a,s,1), edge(b,s,1), edge(b,.82*s,1),edge(a,.82*s,1),0xb0582a)
            m.quad(edge(a,.82*s,1),edge(b,.82*s,1),edge(b,.82*s,.63),edge(a,.82*s,.63),DARK)
        m.quad(edge(a,-1,.65),edge(b,-1,.65),edge(b,1,.65),edge(a,1,.65),
               [0xba8350,0xd59d61,0xc69459,0xae7445][i%4])
    for t in (-1,1):
        m.quad(edge(t,1,-.65),edge(t,-1,-.65),edge(t,-1,1),edge(t,1,1),DARK)
        m.box((0,edge(t,0,1)[1],t*2.83),(.43,.08,.095),BRASS)
        m.rod((0,.62,t*2.43),(0,1.08,t*2.43),.057,WOOD,n=8)
        m.rod((0,.96,t*2.43),(0,1,t*2.43),.071,BRASS,n=8)

    # Coiled mooring rope and a small folded seat on the forward deck.
    for j in range(4):
        r = .117 + .036*j
        def knot(i):
            a = i*tau/14
            return (cos(a)*r, .505+.015*cos(2*a)+.006*j, -1.7+sin(a)*r)
        for i in range(14):
            m.rod(knot(i),knot(i+1),.019,0xe3ba7b,n=4)
    m.box((0,.595,-2.04),(.85,.058,.19),WOOD)


def canopy(m):
    for s in (-1,1):
        x = s*.63
        for z in (-1.14,-.38,.38,1.14):
            m.rod((x,.39,z),(x,1.59,z),.05,DARK,n=6)
            for y in (.68,1.34):
                m.rod((x,y,z),(x,y+.06,z),.059,BRASS)
        for y,width,h,col in ((.58,.115,.19,WOOD),(.74,.09,.067,BRASS),(1.44,.11,.12,WOOD)):
            m.box((x,y,0),(width,h,2.39),col)
        # Open diamond tracery, with a softly illuminated silk screen in the middle.
        m.box((x-s*.026,1.048,0),(.018,.597,.72),0xffbc6a)
        for z in (-.76,0,.76):
            diamond = [(x,1.06,z-.32),(x,1.346,z),(x,1.06,z+.32),(x,.785,z)]
            for i in range(4):
                m.rod(diamond[i-1],diamond[i],.023,0xa5532f,n=4)
        m.box((0,.6,s*.71),(1.15,.08,.26),0x9f6037)
        m.box((0,1.48,s*1.15),(1.61,.11,.11),WOOD)
        m.rod((s*.55,1.53,s*1.13),(s*.85,1.53,s*1.13),.039,BRASS)
        m.lantern((s*.823,1.59,1.146),.97)
        m.lantern((s*.823,1.59,-1.146),.74)

    def arc(i,z,offset=0):
        t = pi*i/24
        return ((.906+offset)*cos(t),1.49+(.634+offset)*sin(t),z)

    # Ink-dark lining, reed hoops and a scalloped gold valance at each opening.
    for i in range(24):
        def band(a,b,r,color):
            m.quad(arc(i,a,r),arc(i+1,a,r),arc(i+1,b,r),arc(i,b,r),color)
        band(-1.3,1.3,0,[0xb72618,0xd63319,0xea4a24,0xc72b19][i%4])
        band(-1.299,1.299,-.021,0x882c21)
        for s in (-1,1):
            band(s*.39,s*.44,.009,0x8b291b)
            band(s*.414,s*.427,.012,BRASS)
            band(s*1.14,s*1.166,.009,BRASS)
            band(s*1.214,s*1.3,.013,BRASS)
            m.quad(arc(i,s*1.3,.014),arc(i+1,s*1.3,.014),
                   arc(i+1,s*1.3,-.05),arc(i,s*1.3,-.05),0x964020)
            m.tri(arc(i,s*1.302,-.04),arc(i+1,s*1.302,-.04),arc(i+.5,s*1.302,-.114),GILT)
            if i%2:
                m.tri(arc(i-1,s*.87,.007),arc(i+1,s*.87,.007),arc(i,s*1.05,.008),0xf38a32)
    for s in (-1,1):
        m.box((s*.9,1.475,0),(.057,.078,2.63),BRASS)
        m.box((s*.896,1.391,0),(.03,.104,2.55),SILK)
        for i in range(18):
            z = -1.26+.14*i
            m.tri((s*.899,1.34,z),(s*.899,1.34,z+.14),(s*.899,1.265,z+.07),0xeaa540)


def build(m):
    hull(m)
    canopy(m)
