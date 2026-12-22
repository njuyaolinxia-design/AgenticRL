"""Original bankside meshes for the painted river. Y up, +Z towards the viewer."""
from math import sin, cos, tau
from random import Random


def _branch(m, points, bark=0x584237):
    """Overlapping tapered sections give a crooked, continuous trunk."""
    for a, b in zip(points, points[1:]):
        start = tuple(u + .05*(u-v) for u, v in zip(a[:3], b[:3]))
        m.rod(start, b[:3], a[3], bark, end=b[3], n=5 if a[3] > .021 else 3)


def _roots(m):
    for i in range(5):
        t = i*tau/5
        m.rod((0, .064, 0), (.157*cos(t), -.043, .128*sin(t)),
              .042, 0x50372C, end=.009, n=4)


def _needles(m, rng, x, y, z, size, count=12):
    """Irregular, overlapping fans of needles, dark below and gold-green above."""
    greens = (0x1B423D, 0x2E584B, 0x426856, 0x5B795B, 0x819664)
    center = (x, y+.29*size, z)
    stem = (x, y-.115*size, z)
    edge = []
    for i in range(count):
        a = i*tau/count
        d = size*rng.uniform(.69, 1.16)
        edge.append((x+d*cos(a), y+size*rng.uniform(-.07,.14), z+.82*d*sin(a)))
    for i, p in enumerate(edge):
        q = edge[i-1]
        m.tri(stem, q, p, greens[rng.randrange(2)])
        m.tri(center, p, q, greens[rng.randrange(1,4)])
        # Split each skirt into two angled brush strokes.
        for t in (.25,.68):
            a, b, c = (u+t*(v-u) for u,v in zip(p,q))
            tip = (x+1.26*(a-x), b+size*rng.uniform(.03,.32), z+1.24*(c-z))
            m.tri(q, p, tip, greens[rng.randrange(1,5)])
        if i%2 == 0:
            m.tri(center, p, (p[0]-.09*size,p[1]+.27*size,p[2]),
                  0xA4A768 if i%4 else 0x708859)


def pine(m):
    """Windswept pine with exposed roots and alternating tiers of cloud-like boughs."""
    rng = Random(481)
    _roots(m)
    trunk = [(0,-.106,0,.082), (-.018,.108,0,.063), (.048,.257,.028,.052),
             (.143,.355,.021,.043), (.137,.443,-.013,.039), (.041,.591,-.018,.032),
             (.052,.663,.024,.027), (.169,.732,.047,.022), (.243,.842,.027,.016),
             (.219,.921,.026,.01), (.289,.956,.007,.006)]
    _branch(m, trunk)
    # Branch forks are placed individually so the tree reads well against pale sky.
    arms = [
        (3, (.24,.366,.067), (.422,.431,.079), .161),
        (4, (.22,.485,-.15), (.31,.527,-.284), .156),
        (5, (-.162,.516,.04), (-.313,.584,.081), .166),
        (5, (.078,.644,-.192), (-.055,.678,-.291), .148),
        (6, (-.018,.647,.174), (.055,.692,.302), .143),
        (7, (.363,.683,.101), (.462,.732,.195), .14),
        (7, (.108,.821,-.068), (-.074,.857,-.016), .153),
        (8, (.327,.838,-.092), (.389,.891,-.141), .127),
        (9, (.198,.882,.151), (.224,.927,.228), .117),
    ]
    for i, elbow, tip, size in arms:
        root = trunk[i]
        _branch(m, [(*root[:3],root[3]*.56), (*elbow,.011), (*tip,.005)])
        fork = ((elbow[0]+tip[0])*.5, tip[1]+.043, tip[2]-.079)
        m.rod(elbow, fork, .007, 0x514234, end=.003, n=3)
        _needles(m, rng, *tip, size)
        _needles(m, rng, *fork, .73*size, 8)
    _needles(m, rng, *trunk[-1][:3], .158)
    _needles(m, rng, .136,.95,.016,.114)


def _blossoms(m, rng, x, y, z, size):
    """Layer small masses of bloom, with bright individual flowers at their edges."""
    peach = (0xC2564C,0xED7762,0xFF957F,0xFFB098,0xFFD1BB,0xFFE8CD)
    for j in range(4):
        a = tau*j/3 + .31
        r = size*(.52 if j<3 else .66)
        u = x + (.63*size*cos(a) if j<3 else 0)
        v = y + size*(rng.uniform(-.14,.14) if j<3 else .41)
        w = z + (.63*size*sin(a) if j<3 else 0)
        top, low = (u,v+r*.74,w), (u,v-r*.55,w)
        ring = []
        for i in range(8):
            t = i*tau/8
            d = rng.uniform(.72,1.22)*r
            ring.append((u+d*cos(t), v+r*rng.uniform(-.2,.25), w+d*sin(t)))
        for i, p in enumerate(ring):
            q = ring[i-1]
            m.tri(low,q,p,peach[rng.randrange(1,4) if j==3 else rng.randrange(3)])
            m.tri(top,p,q,peach[rng.randrange(3,6) if j==3 else rng.randrange(2,5)])
            a,b,c = p
            # A pale petal and a coral petal meet at the same calyx.
            h = r*rng.uniform(.25,.56)
            m.tri(p,(a+h,b+h*.35,c),(a-h*.24,b+h,c+h*.46),peach[rng.randrange(3,6)])
            if i%2:
                m.tri(p,(a,b+h*.52,c+h),(a-h,b-.05*h,c+.3*h),peach[rng.randrange(1,4)])


def peach(m):
    """A forked flowering tree with open pockets between the blossom sprays."""
    rng = Random(692)
    _roots(m)
    trunk = [(0,-.101,0,.079), (.023,.184,-.027,.053), (-.052,.32,.018,.042),
             (-.032,.479,.034,.033), (.096,.574,.049,.025), (.112,.717,.01,.018),
             (.067,.809,-.012,.013), (.143,.897,-.058,.005)]
    _branch(m, trunk, 0x603D32)
    forks = [
        (2,(.133,.367,.067),(.333,.424,.125),(.487,.553,.163), .133),
        (3,(-.147,.585,.018),(-.321,.631,.042),(-.381,.706,.041), .138),
        (3,(-.054,.54,-.138),(-.108,.626,-.237),(-.002,.755,-.33), .177),
        (4,(.224,.641,.033),(.354,.621,-.038),(.408,.735,-.099), .167),
        (5,(.08,.747,.126),(-.046,.765,.236),(-.144,.823,.246), .15),
        (5,(.165,.762,.106),(.253,.827,.213),(.297,.868,.279), .123),
        (6,(-.067,.821,.062),(-.184,.831,-.04),(-.207,.923,-.037), .112)
    ]
    for i, elbow, split, tip, size in forks:
        _branch(m, [(*trunk[i][:3],.022 if i<4 else .013),
                    (*elbow,.014), (*split,.009), (*tip,.004)], 0x613A31)
        _blossoms(m, rng, *tip, size)
        if i<=5:
            bud = (split[0]-.026,split[1]+.102,split[2]+.118)
            m.rod(split,bud,.007,0x70452D,end=.002,n=3)
            _blossoms(m,rng,*bud,size*.66)
    _blossoms(m,rng,*trunk[-1][:3],.16)


def _cliff(m, rng, x, z, width, depth, profile, sides, foot=False):
    """Vertical faults persist across strata. Profile rows give height, radius and lean."""
    stone = (0x46605D,0x597975,0x6F8981,0x89A297,0xA0A999,0xB4B8A3)
    moss = (0x345648,0x577553,0x789466,0x96A665)
    ridges = [(i*tau/sides, rng.uniform(.72,1.06), rng.uniform(-.039,.04))
              for i in range(sides)]
    prev = None
    for j,(y,w,lean) in enumerate(profile):
        band = []
        for a,r,offset in ridges:
            distance = r*w*rng.uniform(.934,1.063)
            dy = offset+rng.uniform(-.015,.015)
            band.append((x+width*(distance*cos(a)+lean), y+dy if j else (-.4 if foot else -.12),
                         z+depth*(distance*sin(a)+lean*.33)))
        if prev:
            for i,p in enumerate(band):
                q = band[i-1]
                b,c = prev[i],prev[i-1]
                a, r, _ = ridges[i]
                tone = min(5,max(0,round(2+(r-.9)*8+1.37*sin(a-.62)+y)))
                shelf = profile[j-1][1] > w+.116
                shade = moss[rng.randrange(3)] if shelf and j>1 and i%3 else stone[tone]
                m.quad(q,p,b,c,shade)
                if j>1 and (i+j)%3==1:
                    # Short broken striations on exposed faces. Anchor on the rock itself.
                    u = (b[0]+.004*cos(a), b[1], b[2]+.004*sin(a))
                    v = (p[0]+.004*cos(a), p[1], p[2]+.004*sin(a))
                    tip = tuple(k+.13*(l-k) for k,l in zip(v,q))
                    m.tri(u,v,tip,0x395954 if i%2 else 0xC5C2A4)
        prev = band
    y, _, lean = profile[-1]
    top = (x+width*lean,y+.045,z+depth*lean*.33)
    for i,p in enumerate(prev):
        q = prev[i-1]
        m.tri(top,p,q,moss[rng.randrange(1,4)] if i%4 or foot else stone[4])
        if i%3:
            # Slender leaves along the lip soften the rock silhouette.
            for j in range(3):
                h = rng.uniform(.033,.081) if foot else rng.uniform(.014,.03)
                m.tri(p, tuple(a+.18*(b-a) for a,b in zip(p,q)),
                      (p[0]+h*(j-1),p[1]+h,p[2]+rng.uniform(-h,h)),moss[j+1])


def crag(m):
    """Three weathered spires, connected at the foot and split above the first terrace."""
    rng = Random(884)
    _cliff(m,rng,-.063,-.087,.88,.89,
           [(-.128,1.04,0),(.169,.936,.018),(.344,.783,.067),(.458,.705,.046),
            (.517,.534,.074),(.687,.512,.173),(.761,.391,.188),(.897,.328,.181),
            (.932,.242,.136)],25)
    _cliff(m,rng,.41,.238,.513,.548,
           [(-.122,1,0),(.199,.983,.031),(.32,.762,-.05),(.481,.653,.04),
            (.638,.642,.144),(.711,.443,.131)],15)
    _cliff(m,rng,-.475,.162,.469,.612,
           [(-.124,1,0),(.219,.88,-.028),(.264,.749,.016),
            (.39,.689,.08),(.509,.483,.135)],14)
    # A small, wind-bent pine on the shoulder, sized for a tall, narrow peak.
    _branch(m, [(-.43,.49,.178,.016),(-.474,.559,.198,.011),(-.416,.604,.215,.004)])
    _needles(m,rng,-.417,.605,.21,.082,9)
    _needles(m,rng,-.518,.567,.187,.062,8)


def rock(m):
    """Low layered bank with a mossy top and overlapping fractured toe."""
    rng = Random(401)
    _cliff(m,rng,-.07,-.053,.879,.964,
           [(-.438,.967,0),(.126,1,0),(.293,.815,-.045),
            (.682,.776,.023),(.784,.603,.112),(.902,.43,.161)],14,True)
    _cliff(m,rng,.49,.441,.491,.507,
           [(-.413,1,0),(.183,.911,.082),(.423,.71,-.047),(.484,.539,-.053)],9,True)
