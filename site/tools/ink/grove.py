"""Original bankside meshes for the painted river. Y up, +Z towards the viewer."""
from math import sin, cos, tau
from random import Random


def _branch(m, points, bark=0x584237):
    """Overlapping tapered sections give a crooked, continuous trunk."""
    for a, b in zip(points, points[1:]):
        start = tuple(u + .05*(u-v) for u, v in zip(a[:3], b[:3]))
        m.rod(start, b[:3], a[3], bark, end=b[3], n=5 if a[3] > .021 else 3)


def _trunk(m, points, bark):
    """Twist continuous flutes of bark around the bends, without joints or end caps."""
    previous = None
    for k,(x,y,z,radius) in enumerate(points):
        # Turn the section normal from Y to the tangent of the centreline.
        a,b = points[max(0,k-1)], points[min(len(points)-1,k+1)]
        axis = [v-u for u,v in zip(a[:3], b[:3])]
        length = sum(t*t for t in axis)**.5
        dx,dy,dz = (t/length for t in axis)
        ring = []
        for i in range(8):
            t = tau*i/8 + .24*k
            r = radius*(1.04 if i%2 else .91)
            u,v = r*cos(t),r*sin(t)
            h = dx*u+dz*v
            ring.append((x+u-dx*h/(1+dy),y-h,z+v-dz*h/(1+dy)))
        if previous:
            for i,p in enumerate(ring):
                shade = (0,2,1,3,2,1,2,0)[i]
                m.quad(ring[i-1],p,previous[i],previous[i-1],bark[shade])
        previous = ring

    for i in range(5):
        t = i*tau/5
        elbow = (.082*cos(t),.016,.067*sin(t),.019)
        tip = (.173*cos(t+.31),-.044,.135*sin(t+.31),.004)
        _branch(m, [(0,.07,0,.028),elbow,tip], bark[1])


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


def _pine_spray(m, rng, x, y, z, size, count=10):
    """Cupped sprays of needles radiate from an open, swept-back crown."""
    ink = (0x183C37,0x215045,0x35614D,0x4C7754,0x71935D,0xA0AF69)
    phase = rng.random()*tau
    heel, crest = (x,y,z), (x,y+.24*size,z)
    for i in range(count):
        a = phase+tau*(i+rng.uniform(-.17,.17))/count
        d = size*rng.uniform(.76,1.19)
        lift = rng.uniform(-.19,.19)
        def at(out,across,up):
            u = out*cos(a)-across*sin(a)
            v = out*sin(a)+across*cos(a)
            return (x+d*u, y+size*(up+out*lift), z+.79*d*v)
        # The shaded undersides touch at the branch. Ragged outer edges admit sky.
        left, right = at(.61,-.255,.026), at(.68,.24,.10)
        m.tri(heel,left,right,ink[i%2])
        m.tri(crest,right,left,ink[1+i%3])
        joint = at(.56,.014,.174)
        m.tri(left,joint,at(.94,-.27,.096),ink[rng.randrange(1,4)])
        m.tri(joint,right,at(1.03,.21,.22),ink[rng.randrange(1,4)])
        outer = at(1.08,-.03,.01)
        m.tri(left,right,outer,ink[1+i%2])
        # Kicked-up tips on alternate branches break the contour in profile.
        m.tri(joint,outer,at(.96,.018,rng.uniform(.25,.46)),ink[2+i%3])
        if i%2:
            m.tri(crest,joint,at(.57,-.13,rng.uniform(.34,.48)),ink[3+i%3])


def pine(m):
    """Windswept pine with exposed roots and alternating tiers of cloud-like boughs."""
    rng = Random(481)
    trunk = [(0,-.106,0,.066), (-.018,.108,0,.046), (.048,.257,.028,.039),
             (.143,.355,.021,.033), (.137,.443,-.013,.028), (.041,.591,-.018,.024),
             (.052,.663,.024,.019), (.169,.732,.047,.016), (.243,.842,.027,.012),
             (.219,.921,.026,.008), (.289,.956,.007,.004)]
    _trunk(m, trunk, (0x352F2A,0x483A30,0x5A4736,0x856948))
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
        _branch(m, [(*root[:3],root[3]*.58), (*elbow,.009), (*tip,.003)])
        fork = ((elbow[0]+tip[0])*.5, tip[1]+.043, tip[2]-.079)
        m.rod(elbow,fork,.006,0x514234,end=.002,n=3)
        # A short secondary fork, seen in the gap beneath each cloud.
        spur = (elbow[0]-.036,elbow[1]+.045,elbow[2]+.038)
        bud = (spur[0]+.023,spur[1]+.047,spur[2]+.025)
        _branch(m, [(*elbow,.005),(*spur,.003),(*bud,.001)])
        _pine_spray(m,rng,*tip,size,12)
        _pine_spray(m,rng,*fork,.74*size,8)
        _pine_spray(m,rng,*bud,.32*size,4)
    _pine_spray(m,rng,*trunk[-1][:3],.158)
    m.rod(trunk[-2][:3],(.136,.95,.016),.005,0x514234,end=.002,n=3)
    _pine_spray(m,rng,.136,.95,.016,.114)


def _bloom(m, rng, center, radius, angle, tilt, tone):
    """A five-lobed cup turned away from its twig, coral in shade, cream in sun."""
    pink = (0xB54545,0xDD625A,0xF78171,0xFF9A86,0xFFB7A2,0xFFD1BB,0xFFEAD5)
    x,y,z = center
    phase = rng.random()*tau
    rim = []
    for i in range(10):
        t = phase+i*tau/10
        length = radius*(rng.uniform(.87,1.12) if i%2 else .58)
        u,v = length*cos(t),length*sin(t)
        h = radius*(.31 if i%2 else .13)
        radial = h*cos(tilt)-v*sin(tilt)
        rim.append((x+radial*cos(angle)-u*sin(angle),y+h*sin(tilt)+v*cos(tilt),
                    z+radial*sin(angle)+u*cos(angle)))
    for i in range(1,10,2):
        color = pink[tone+int(rim[i][1]>y)+int(i%4==1)]
        m.tri(center,rim[i],rim[i-1],color)
        m.tri(center,rim[(i+1)%10],rim[i],color)
    # A tiny, warm heart on the most exposed flowers.
    if tone>=3:
        core = [tuple(a+.24*(b-a) for a,b in zip(center,rim[i])) for i in (1,5,7)]
        m.tri(*core,0xF7AE55)


def _blossoms(m, rng, x, y, z, size):
    """Four diverging twigs carry flowers at different heights and orientations."""
    phase = rng.random()*tau
    for j in range(4):
        a = phase+j*tau/4+rng.uniform(-.23,.23)
        length = size*rng.uniform(.52,.86)
        def at(out,across,up):
            return (x+length*(out*cos(a)-across*sin(a)),y+up*size,
                    z+length*(out*sin(a)+across*cos(a)))
        lift = rng.uniform(-.19,.19)
        tip, high, low = at(1,0,lift),at(.67,.34,lift+.31),at(.44,-.26,lift-.12)
        node = at(.42,0,lift*.42)
        m.tri((x,y,z),tip,at(.41,.055,lift*.41),0x663528)
        m.tri(node,high,at(.53,0,lift*.53),0x7D533C)
        m.tri(node,low,at(.31,0,lift*.31),0x984935)
        _bloom(m,rng,tip,size*rng.uniform(.49,.61),a,rng.uniform(-.58,.62),1+j%3)
        _bloom(m,rng,high,size*.55,a+.72,rng.uniform(.46,1.39),3+j%2)
        _bloom(m,rng,low,size*.53,a-.83,-.37,j%3)


def peach(m):
    """A forked flowering tree with open pockets between the blossom sprays."""
    rng = Random(692)
    trunk = [(0,-.101,0,.061), (.023,.184,-.027,.041), (-.052,.32,.018,.031),
             (-.032,.479,.034,.025), (.096,.574,.049,.019), (.112,.717,.01,.014),
             (.067,.809,-.012,.009), (.143,.897,-.058,.004)]
    _trunk(m, trunk, (0x412D26,0x58382D,0x714535,0x95634A))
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
        _branch(m, [(*trunk[i][:3],.017 if i<4 else .01),
                    (*elbow,.009), (*split,.006), (*tip,.002)], 0x613A31)
        # A few lanceolate leaves under the first flush of buds.
        u,v,w = elbow
        leaf = (u-.034,v+.069,w+.045)
        m.tri(elbow,(u-.031,v+.026,w+.028),leaf,0x54774D)
        m.tri(elbow,leaf,(u-.001,v+.04,w+.028),0x8D9C5D)
        _blossoms(m, rng, *tip, size)
        if i<=5:
            bud = (split[0]-.026,split[1]+.102,split[2]+.118)
            m.rod(split,bud,.007,0x70452D,end=.002,n=3)
            _blossoms(m,rng,*bud,size*.66)
    _blossoms(m,rng,*trunk[-1][:3],.16)


def _cliff(m, rng, x, z, width, depth, profile, sides, foot=False):
    """Sweep a broken ridge through inclined beds of stone. Rows give y, radius, lean."""
    stone = (0x294945,0x395955,0x4B6966,0x63807B,0x82988D,0xA0AC98,0xC6C3A2)
    moss = (0x274E43,0x41654C,0x608055,0x829B60,0xADB66B)
    phase = rng.random()*tau
    ridges = []
    for i in range(sides):
        a = tau*(i+rng.uniform(-.17,.17))/sides
        # Fractures divide the same ridge from water level to skyline.
        r = rng.uniform(.83,1.07) - (.245 if i%4 == 1 else 0)
        tilt = .67*sin(a+phase) + .33*sin(3*a-phase)
        ridges.append((a,r,tilt))
    height = profile[-1][0]
    relief = height*(.15 if foot else .079)
    prev = None
    for j,(y,w,lean) in enumerate(profile):
        band = []
        for a,r,tilt in ridges:
            # Keep a broad foot for the trees. Cut deeper flutes towards each crest.
            distance = w*(r+(1-r)*.48*(1-y/height))*rng.uniform(.94,1.05)
            t = a+.17*y/height
            h = y+relief*(tilt+rng.uniform(-.12,.12)) if j else (-.4 if foot else -.12)
            band.append((x+width*(distance*cos(t)+lean),h,
                         z+depth*(distance*sin(t)+.39*lean)))
        if prev:
            ledge = profile[j-1][1]-w > .103
            for i,p in enumerate(band):
                q,b,c = band[i-1],prev[i],prev[i-1]
                a,r,tilt = ridges[i]
                # Colour follows the same folds across beds, like vertical ink washes.
                light = 1.4*sin(a-.58)+3*(r-ridges[i-1][1])
                tone = round(2.2+light+1.3*y/height+(.65 if ledge else 0))
                tone = min(5,max(1,tone))
                green = ledge and j>1 and sin(a*2+phase+.6*j) > -.13
                shade = moss[1+tone//2] if green else stone[tone]
                # Carve a narrow raised facet into the exposed edge, sharing all four
                # boundary vertices. No floating brush strokes or overlapping decals.
                if j>1 and (r<.78 or (i+2*j)%5 == 0):
                    u,v = (.33,.57) if ledge else (.074,.22)
                    tx,ty,tz = (k+u*(l-k)+v*(s-k) for k,l,s in zip(p,q,b))
                    t = (tx+.037*width*w*cos(a),ty,tz+.037*depth*w*sin(a))
                    m.tri(q,p,t,moss[4] if green else stone[tone+1])
                    m.tri(p,b,t,stone[tone-1])
                    m.tri(q,t,b,shade)
                else:
                    m.tri(q,p,b,shade)
                m.tri(q,b,c,moss[1] if green else stone[tone-1] if tilt<.35 else shade)
        prev = band
    # Off-centre, chipped peaks break up the skyline above the last shelf.
    top = (x+width*(lean+.23*w),height*(1.14 if foot else 1.112),z+depth*(lean*.39-.22*w))
    for i,p in enumerate(prev):
        q = prev[i-1]
        grassy = sin(ridges[i][0]*2+phase) > (-.62 if foot else .12)
        m.tri(top,p,q,moss[2+i%2] if grassy else stone[3+i%3])
        if grassy and i%2 and sides>7:
            for k in range(3):
                h = height*rng.uniform(.036,.093) if foot else height*rng.uniform(.014,.036)
                m.tri(p, tuple(a+.16*(b-a) for a,b in zip(p,q)),
                      (p[0]+h*(k-1),p[1]+h,p[2]+rng.uniform(-h,h)),moss[k+2])


def crag(m):
    """An asymmetric cluster with deep saddles between the main peak and its spurs."""
    rng = Random(884)
    _cliff(m,rng,-.063,-.087,.88,.89,
           [(-.12,1,0),(.149,.93,.018),(.28,.692,.057),(.354,.737,.046),
            (.41,.581,.061),(.624,.496,.148),(.693,.337,.185),(.742,.349,.202),
            (.836,.245,.236),(.899,.128,.279)],25)
    _cliff(m,rng,.41,.238,.513,.548,
           [(-.12,1,0),(.19,.96,.031),(.276,.726,-.05),(.436,.667,.03),
            (.51,.483,.123),(.641,.42,.177),(.704,.155,.258)],15)
    _cliff(m,rng,-.475,.162,.469,.612,
           [(-.12,1,0),(.219,.865,-.028),(.264,.69,.016),(.37,.728,.055),
            (.442,.542,.095),(.49,.383,.122)],14)
    _cliff(m,rng,-.395,-.42,.354,.421,
           [(-.12,1,0),(.31,.834,.035),(.462,.524,.134),(.693,.39,.211),
            (.746,.145,.262)],9)
    _cliff(m,rng,-.03,.561,.297,.343,
           [(-.12,1,0),(.168,.83,.084),(.227,.579,.127),(.36,.193,.28)],8)
    # A small, wind-bent pine on the shoulder, sized for a tall, narrow peak.
    _branch(m, [(-.43,.49,.178,.016),(-.474,.559,.198,.011),(-.416,.604,.215,.004)])
    _needles(m,rng,-.417,.605,.21,.082,9)
    _needles(m,rng,-.518,.567,.187,.062,8)


def rock(m):
    """Layered banks with a pronounced undercut, broken ledges and loose scree."""
    rng = Random(401)
    _cliff(m,rng,-.07,-.053,.879,.964,
           [(-.4,.953,0),(.127,1,.014),(.265,.82,-.021),(.326,.874,-.052),
            (.504,.786,-.018),(.588,.614,.019),(.685,.629,.046),
            (.791,.461,.122),(.866,.253,.161)],16,True)
    _cliff(m,rng,.49,.441,.491,.507,
           [(-.4,1,0),(.179,.916,.058),(.222,.714,-.015),(.361,.755,-.079),
            (.431,.523,-.069),(.498,.246,-.102)],10,True)
    for x,z,w,h in [(-.61,.54,.35,.45),(-.21,.79,.216,.313),(.681,-.343,.269,.398),
                    (.807,-.069,.14,.205),(-.851,.18,.144,.221)]:
        _cliff(m,rng,x,z,w,w*.85,
               [(-.4,1,0),(h*.53,.925,.04),(h,.453,-.116)],6,True)
