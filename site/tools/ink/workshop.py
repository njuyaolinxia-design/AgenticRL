"""Blender construction helpers. Designs use the river's Y-up axes in metres."""
from math import sin, cos, tau
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def native(p):
    x, y, z = p
    return x, -z, y


class Model:
    def __init__(self):
        self.ids = {}
        self.faces = []
        self.colors = []

    def face(self, coords, color):
        face = tuple(dict.fromkeys(self.ids.setdefault(native(p), len(self.ids)) for p in coords))
        if len(face) >= 3:
            self.faces.append(face)
            self.colors.append(color)

    def tri(self, a, b, c, color):
        self.face((a, b, c), color)

    def quad(self, a, b, c, d, color):
        self.face((a, b, c, d), color)

    def box(self, center, dims, color):
        x, y, z = center
        w, h, d = (v * .5 for v in dims)
        base = [(x + i*w, y-h, z + j*d) for i,j in ((1,1),(-1,1),(-1,-1),(1,-1))]
        top = [(a, y+h, c) for a, _, c in base]
        self.face(base, color)
        self.face(top[::-1], color)
        for i in range(4):
            self.quad(base[i-1], top[i-1], top[i], base[i], color)

    def rod(self, a, b, radius, color, end=None, n=6):
        a, b = Vector(a), Vector(b)
        axis = (b-a).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        rays = [cos(tau*i/n)*u + sin(tau*i/n)*v for i in range(n)]
        bottom = [tuple(a+radius*r) for r in rays]
        top = [tuple(b+(radius if end is None else end)*r) for r in rays]
        for i in range(n):
            self.quad(bottom[i-1], bottom[i], top[i], top[i-1], color)
        self.face(bottom[::-1], color)
        self.face(top, color)

    def lantern(self, point, size=1):
        x, y, z = point
        def axis(h):
            return (x, y-h*size, z)
        gold = 0xf6bc64
        self.rod(axis(0), axis(.14), .014*size, 0x623d2a, n=4)
        self.rod(axis(.12), axis(.16), .08*size, gold, n=8)
        # Pleated silk, wrapped between two brass discs.
        profile = [(.16,.08), (.22,.166), (.33,.19), (.45,.166), (.51,.08)]
        for j, ((a,r), (b,s)) in enumerate(zip(profile,profile[1:])):
            def at(i,h,width):
                angle = i*tau/12
                return (x+size*width*cos(angle), y-h*size, z+size*width*sin(angle))
            shade = [0xd8441a, 0xff7022, 0xff9831, 0xb42c1a][j]
            for i in range(12):
                self.quad(at(i,a,r), at(i+1,a,r), at(i+1,b,s), at(i,b,s),
                          shade if i%2 else [0xe85a21,0xff9831,0xffb34e,0xdf411e][j])
        self.rod(axis(.51), axis(.55), .084*size, gold, n=8)
        self.rod(axis(.55), axis(.8), .017*size, 0xc23819, end=.038*size,n=5)

    def finish(self, name, material):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.ids.keys(), [], self.faces)
        mesh.update()
        assert len(self.colors) == len(mesh.polygons)
        # Bake a small set of skylight rays per face. Timber below eaves and
        # stones beneath the arch stay in shadow even on a phone without SSAO.
        bvh = BVHTree.FromPolygons(list(self.ids), self.faces)
        sky = [Vector(d).normalized() for d in ((-.4,.2,1),(.2,-.7,.5),
               (-.7,-.4,.6),(.85,.1,.52),(.32,.74,.44))]
        colors = mesh.color_attributes.new(name='Ink',type='BYTE_COLOR',domain='CORNER')
        for face, color in zip(mesh.polygons,self.colors):
            center = face.center
            hits = sum(bvh.ray_cast(center + ray*.003, ray, 1.25)[0] is not None for ray in sky)
            # Many parts are open shells seen from both sides.
            n = face.normal
            value = .84 + .13*abs(n.z) + .13*abs(n.dot(sky[2])) - .038*hits
            # A small palette of wash strengths keeps adjacent corners
            # shareable in glTF, leaving space for carved details.
            value = round(value*20)/20
            rgb = [min(1, value*((color>>shift)&255)/255) for shift in (16,8,0)]
            for loop in face.loop_indices:
                colors.data[loop].color_srgb = (*rgb, 1)
        mesh.materials.append(material)
        obj = bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        mesh.calc_loop_triangles()
        print(name, len(mesh.vertices), 'vertices,', len(mesh.loop_triangles), 'triangles')
        return obj
