"""Build the original Hearthbank inspection parcel with Python, NumPy and Pillow."""
from collections import defaultdict
from io import BytesIO
import json
import math
from pathlib import Path
import random
import struct

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


OUTPUT = Path(__file__).with_name("hearthbank.glb")
random.seed(79)
RNG = np.random.default_rng(79)
GROUPS = defaultdict(list)
PIVOTS = {}
X_MIN, X_MAX, Z_MIN, Z_MAX = -23, 23, -17, 17
EAST_TRAIL = [(8,5,1.52),(12,3,1.67),(15,-3,2.3),(17,-9,3.57),(20,-17,4.91)]
WEST_CROSSING_TRAIL = [(-10,7,1.47),(-11.9,1,1.48),(-12,-5,1.63),
                       (-10.5,-9.8,2.8),(-7.2,-13.2,3.48),(-3.64,-13.2,3.48)]
EAST_CROSSING_TRAIL = [(6,-13.2,3.48),(9.7,-13.2,3.58),(13.5,-12.2,3.76),(18.37,-12.2,3.99)]
PATHS = [
    ([(-16,17),(-15.18,13.2),(-13.6,10.2),(-9,7),(-2,5),(8,5)],1.65),
    ([point[:2] for point in EAST_TRAIL],1.45),
    ([(-10,7),(-8.7,4),(-6.9,2.1)],.95),
    ([(15,-3),(18.7,-5),(20.2,-8.5)],.86),
    ([point[:2] for point in WEST_CROSSING_TRAIL],1.04),
    ([point[:2] for point in EAST_CROSSING_TRAIL],1.04),
]


def river(z):
    return 3 + 1.9 * np.sin(z * .105) - 2.9 * np.exp(-((z + 3.1) / 3.6) ** 2)


def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def grade_trail(ground, x, z, route, width):
    shape = np.broadcast_shapes(np.shape(x),np.shape(z))
    nearest = np.full(shape,np.inf,dtype=np.float32)
    target = np.zeros(shape,dtype=np.float32)
    for (a,b,ya),(c,d,yb) in zip(route,route[1:]):
        t = np.clip(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2),0,1)
        dist = (x-a-t*(c-a))**2+(z-b-t*(d-b))**2
        target = np.where(dist<nearest,ya+(yb-ya)*t,target)
        nearest = np.minimum(nearest,dist)
    weight = 1-smooth((np.sqrt(nearest)-width)/1.45)
    return ground+(target-ground)*weight


def height(x, z):
    bank = smooth((np.abs(x - river(z)) - 1.55) / 2.45)
    shelves = 1.06 * smooth((-z - 4.5 + .19 * x) / 2.1)
    shelves += 1.55 * smooth((-z - 9 + .15 * x) / 2)
    shelves += 1.0 * smooth((-z - 14 + .11 * x) / 1.6)
    ground = 1.46 + shelves + .17 * np.sin(.48 * x + .32 * z)
    ground += .11 * np.cos(.7 * z - .22 * x)
    # Keep the mill foundation and both bridge approaches level.
    flat = smooth((5.9 - np.maximum(np.abs(x + 8), np.abs(z + 2))) / 1.25)
    ground = ground * (1 - flat) + 1.46 * flat
    landing = smooth((3.1 - np.abs(z - 5)) / 1.5)
    ground = ground * (1 - landing) + 1.46 * landing
    ground = grade_trail(ground,x,z,WEST_CROSSING_TRAIL,.97)
    ground = grade_trail(ground,x,z,EAST_CROSSING_TRAIL,.97)
    ground = grade_trail(ground,x,z,EAST_TRAIL,1.30)
    bed = -.75 + .13 * np.cos(z * .67 + x)
    return bed * (1 - bank) + ground * bank


def noise(size, frequency):
    image = Image.fromarray(RNG.integers(0, 256, (frequency, frequency), dtype=np.uint8))
    return np.asarray(image.resize((size, size), Image.Resampling.BICUBIC)) / 255 - .5


def path_distance(x, z, points):
    dist = np.full(np.broadcast_shapes(x.shape, z.shape), np.inf)
    for (a, b), (c, d) in zip(points, points[1:]):
        t = np.clip(((x-a)*(c-a)+(z-b)*(d-b)) / ((c-a)**2+(d-b)**2), 0, 1)
        dist = np.minimum(dist, np.hypot(x-a-t*(c-a), z-b-t*(d-b)))
    return dist


def blend(a, b, amount):
    w = np.asarray(amount)[..., None]
    return np.asarray(a) * (1-w) + np.asarray(b) * w


def load_tiles():
    names = ("Grass", "Dirt", "Rock", "Masonry", "Oak", "Shingles",
             "Plaster", "Pine needles", "Stream")
    with Image.open(Path(__file__).with_name("material-source.png")) as atlas:
        width, height = atlas.size
        tiles = {}
        for i, name in enumerate(names):
            row, col = divmod(i, 3)
            crop = atlas.crop((round(col*width/3)+2, round(row*height/3)+2,
                               round((col+1)*width/3)-2, round((row+1)*height/3)-2))
            tiles[name] = np.asarray(crop.convert("RGB"), dtype=np.uint8)
    tiles["Foundation"] = tiles["Masonry"]*.83
    foliage = Image.fromarray(tiles["Pine needles"]).convert("RGBA")
    width, height = foliage.size
    mask = Image.new("L", (width, height))
    draw = ImageDraw.Draw(mask)
    needle_rng = random.Random(612)
    for i in range(29):
        t = (i+1)/31
        center = width/2
        y = height*(.94-.76*t)
        reach = width*(.14+.30*math.sin(math.pi*t)**.8)
        for side in (-1, 1):
            for spray in range(3):
                tip_x = center+side*reach*needle_rng.uniform(.67,1.08)
                tip_y = y-height*needle_rng.uniform(.075,.17)
                draw.line((center,y,tip_x,tip_y),fill=255,width=8)
                for k in range(1,8):
                    fraction=k/8
                    x=center+(tip_x-center)*fraction
                    branch_y=y+(tip_y-y)*fraction
                    draw.line((x,branch_y,x+side*width*.046,branch_y-height*.045),
                              fill=255,width=4)
    draw.line((width*.5,height*.96,width*.5,height*.08),fill=255,width=11)
    foliage.putalpha(mask.filter(ImageFilter.GaussianBlur(.65)))
    tiles["Pine needles"] = np.asarray(foliage)
    return tiles


TILES = load_tiles()


def wheel_wake_texture():
    y, x = np.indices((256, 128), dtype=np.float32)
    across = x/127
    downstream = y/255
    # Two soft streaks peel away from the edges of the immersed paddles.
    spread = .14+.13*downstream
    center = .50+.027*np.sin(downstream*math.tau*2)
    edges = np.exp(-((np.abs(across-center)-spread)/.068)**2)
    fade = smooth(downstream/.10)*(1-smooth((downstream-.36)/.64))
    ripple = .68+.32*np.cos(downstream*math.tau*9+across*11)
    strength = edges*fade*ripple
    rgb = blend([158,188,174], [220,232,219], strength)
    return np.dstack((rgb, strength*108))


TILES["Wheel wake"] = wheel_wake_texture()


def ground_layer(kind, x, z, scale, broad):
    tile = TILES[kind]

    def sample(u, v):
        xx = (np.mod(u, 1) * tile.shape[1]).astype(np.int32)
        zz = (np.mod(v, 1) * tile.shape[0]).astype(np.int32)
        return tile[zz, xx]

    first = sample(x/scale, z/scale)
    second = sample((x*.8-z*.6)/scale+.38, (x*.6+z*.8)/scale+.21)
    return (blend(first, second, smooth(broad*2+.5))*(1+broad[...,None]*.16)).astype(np.float32)


def ground_texture():
    n = 2048
    x = np.linspace(X_MIN, X_MAX, n, dtype=np.float32)[None, :]
    z = np.linspace(Z_MIN, Z_MAX, n, dtype=np.float32)[:, None]
    broad, mottled = (noise(n, f).astype(np.float32) for f in (17, 104))
    grass = ground_layer("Grass", x, z, 6.1, broad)
    dirt = ground_layer("Dirt", x+.7, z, 5.3, broad)
    sx = (height(x+.18,z) - height(x-.18,z)) / .36
    sz = (height(x,z+.18) - height(x,z-.18)) / .36
    elevation = height(x,z)
    rock_z = ground_layer("Rock", z, -elevation, 3.8, broad)
    rock_x = ground_layer("Rock", x, -elevation, 3.8, broad)
    z_weight = np.abs(sx)**2 / (sx**2+sz**2+1e-6)
    stone = blend(rock_x, rock_z, z_weight)
    steep = smooth((np.hypot(sx, sz) - .44 + .4*mottled) / .64)
    mix = np.zeros((n,n), dtype=np.float32)
    for points, width in PATHS:
        distance = path_distance(x,z,points).astype(np.float32)
        mix = np.maximum(mix, smooth((width-distance+mottled*.8)/.85))
    rgb = blend(blend(grass, dirt, mix), stone, steep*.95)
    wet_bank = smooth((.67-elevation)/1.15)
    return blend(rgb, rgb*[.64,.75,.73], wet_bank*.81)


def face(group, material, points, uv=None):
    points = np.asarray(points, dtype=float)
    normal = np.cross(points[1]-points[0], points[2]-points[0])
    length = np.linalg.norm(normal)
    if length <= 1e-8:
        raise ValueError(f"Degenerate face in {group}")
    normal /= length
    if uv is None:
        edges = np.roll(points, -1, axis=0) - points
        edge = np.argmax(np.linalg.norm(edges, axis=1)) if material == "Oak" else 0
        u = edges[edge].copy()
        u /= np.linalg.norm(u)
        v = np.cross(normal,u)
        uv = np.column_stack(((points-points[0])@u, (points-points[0])@v)) / 2.4
        if material == "Oak":
            uv[:,1] += math.sin(float(np.mean(points)*19))*.49+.5
    for i in range(1,len(points)-1):
        GROUPS[group,material].extend(
            [(*points[j], *normal, *uv[j]) for j in (0,i,i+1)])


def solid(group, material, vertices):
    sides = ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
    for side in sides:
        face(group, material, [vertices[i] for i in side])


def box(group, material, position, size, yaw=0):
    x,y,z = position
    w,h,d = (value/2 for value in size)
    c,s = math.cos(yaw),math.sin(yaw)
    vertices = [(x+i*c-k*s,y+j,z+i*s+k*c) for k in (-d,d)
                for i,j in [(-w,-h),(w,-h),(w,h),(-w,h)]]
    solid(group,material,vertices)


def beam(group, material, start, end, width, depth=None):
    start,end = np.asarray(start),np.asarray(end)
    axis = end-start
    axis = axis/np.linalg.norm(axis)
    ref = [0,1,0] if abs(axis[1]) < .97 else [0,0,1]
    side = np.cross(ref,axis)
    side *= width / (2*np.linalg.norm(side))
    up = np.cross(axis,side) * ((depth or width)/width)
    solid(group, material, [p+i*side+j*up for p in (start,end)
                           for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]])


def terrain():
    group = "Terraced terrain"
    xs = np.linspace(X_MIN,X_MAX,101)
    zs = np.linspace(Z_MIN,Z_MAX,77)
    def point(i,j):
        x,z = xs[i],zs[j]
        return (x,height(x,z),z), (i/(len(xs)-1),j/(len(zs)-1))
    for j in range(len(zs)-1):
        for i in range(len(xs)-1):
            p,uv = zip(*(point(a,b) for a,b in ((i,j),(i,j+1),(i+1,j+1),(i+1,j))))
            if (i+j)%2:
                p,uv = p[1:]+p[:1],uv[1:]+uv[:1]
            for ids in [(0,1,2),(0,2,3)]:
                face(group,"Terrain",[p[k] for k in ids],[uv[k] for k in ids])
    for a,b in zip(zs,zs[1:]):
        face("Mill stream","Stream",[(river(a)+3.15,.12,a),(river(a)-3.15,.12,a),
             (river(b)-3.15,.12,b),(river(b)+3.15,.12,b)],[(1,a/5),(0,a/5),(0,b/5),(1,b/5)])


def mill():
    g = "Watermill"
    x,z = -6.9,-2.0
    left,right,back,front = x-2.9,x+2.9,z-2.75,z+2.75
    base,eave = 1.5,5.65
    box(g,"Foundation",(x,1.94,z),(5.94,1.15,5.6))
    box(g,"Plaster",(x,4.0,z),(5.72,3.25,5.43))
    profile = [(-3.38,5.34),(-2.58,5.77),(-1.46,6.76),(-.46,7.45),
               (.46,7.45),(1.46,6.76),(2.58,5.77),(3.38,5.34)]
    distance = 0
    for (a,ya),(b,yb) in zip(profile,profile[1:]):
        next_distance = distance + math.hypot(b-a, yb-ya)/2.35
        face(g,"Shingles",[(x+a,ya,back-.43),(x+a,ya,front+.43),
             (x+b,yb,front+.43),(x+b,yb,back-.43)],
             [(0,distance),(2.65,distance),(2.65,next_distance),(0,next_distance)])
        for wall, edge in ((back,back-.43),(front,front+.43)):
            underside = [(x+a,ya-.12,edge),(x+a,ya-.12,wall),
                         (x+b,yb-.12,wall),(x+b,yb-.12,edge)]
            face(g,"Oak",underside if edge>wall else underside[::-1])
        distance = next_distance
        for zz in (back-.43,front+.43):
            beam(g,"Oak",(x+a,ya-.05,zz),(x+b,yb-.05,zz),.13)
        if min(ya,yb) >= 5.77:
            for zz in (back-.004,front+.004):
                p = [(x+a,eave-.075,zz),(x+b,eave-.075,zz),(x+b,yb-.11,zz),(x+a,ya-.11,zz)]
                face(g,"Plaster",p if zz > z else p[::-1])
    for xx in (left,right):
        for zz in (back,front):
            box(g,"Oak",(xx,3.91,zz),(.22,3.47,.22))
        beam(g,"Oak",(xx,5.58,back),(xx,5.58,front),.18)
        beam(g,"Oak",(xx,2.51,back),(xx,2.51,front),.18)
    for yy in (2.51,5.58):
        beam(g,"Oak",(left,yy,front),(right,yy,front),.19)
    for sign in (-1,1):
        beam(g,"Oak",(x+sign*2.7,2.53,front+.03),(x+sign*1.32,4.4,front+.03),.16)
        xx=x+sign*1.92
        box(g,"Oak",(xx,4.45,front+.02),(1.05,1.25,.19))
        box(g,"Window",(xx,4.45,front+.126),(.79,.91,.04))
        box(g,"Oak",(xx,4.45,front+.16),(.81,.07,.055))
        box(g,"Oak",(xx,4.45,front+.16),(.07,.91,.055))
    door_top,door_half = 3.91,.69
    arch = [(x+math.cos(t)*door_half,door_top+math.sin(t)*.47,front+.104)
            for t in np.linspace(0,math.pi,12)]
    face(g,"Oak",[(x-door_half,1.91,front+.104),(x+door_half,1.91,front+.104),*arch])
    for a,b in zip(arch,arch[1:]):
        beam(g,"Masonry",a,b,.16)
    for xx in (x-door_half,x+door_half):
        beam(g,"Masonry",(xx,1.9,front+.11),(xx,door_top,front+.11),.18)
    box(g,"Iron",(x+.32,2.87,front+.19),(.12,.12,.12))
    for i,(level,depth) in enumerate(((1.61,1.38),(1.8,1.02),(1.99,.65))):
        box("Mill steps","Masonry",(x,level,front+.51-i*.10),(1.88,.2,depth))
    box(g,"Foundation",(x-1.8,7.06,z-.95),(.84,2.4,.79))
    box(g,"Masonry",(x-1.8,8.29,z-.95),(1.01,.19,.96))
    box(g,"Window",(x,6.46,front+.02),(.52,.71,.04))
    wheel_z = z-.72
    wheel_x = float(river(wheel_z))-.67
    wheel_y = 1.68
    waterwheel(wheel_x,wheel_y,wheel_z)
    beam(g,"Iron",(right-.08,wheel_y,wheel_z),(wheel_x+.83,wheel_y,wheel_z),.24)
    for zz in (wheel_z-.46,wheel_z+.46):
        beam(g,"Oak",(wheel_x+.77,-.75,zz),(wheel_x+.77,wheel_y+.13,wheel_z),.24)
    box(g,"Oak",(wheel_x+.77,wheel_y,wheel_z),(.28,.42,.46))
    box(g,"Foundation",(right-.13,wheel_y,wheel_z),(.43,.57,.48))
    # The creek drives the submerged paddles directly. The wake stays on the
    # downstream side and is gently animated in the Three.js viewer.
    wake = [(wheel_x+.60,.129,wheel_z-.18),(wheel_x-.60,.129,wheel_z-.18),
            (wheel_x-.20,.129,wheel_z+2.85),(wheel_x+1.40,.129,wheel_z+2.85)]
    face("Paddle wake","Wheel wake",wake,[(1,0),(0,0),(0,1),(1,1)])


def upstream_crossing():
    group = "Upstream stone crossing"
    z = -13.2
    x = float(river(z))
    # The creek enters the parcel beneath an open masonry span.
    radius, rise, spring = 2.45, 1.80, .65
    for side in (-1,1):
        pier_x = x+side*(radius+.35)
        box(group,"Foundation",(pier_x,.43,z),(.73,2.56,2.7))
        box(group,"Masonry",(x+side*3.52,1.09,z),(1.04,2.15,2.7))
        bank_x = x+side*4.48
        box(group,"Masonry",(bank_x,2.01,z),(1.10,2.70,2.7))
    for i in range(13):
        a,b = (math.pi*step/13 for step in (i,i+1))
        points = []
        for zz in (z+1.32,z-1.32):
            points.extend([
                (x+radius*math.cos(a),spring+rise*math.sin(a),zz),
                (x+radius*math.cos(b),spring+rise*math.sin(b),zz),
                (x+(radius+.52)*math.cos(b),spring+(rise+.52)*math.sin(b),zz),
                (x+(radius+.52)*math.cos(a),spring+(rise+.52)*math.sin(a),zz),
            ])
        # Orient the wedge consistently with the other closed solids.
        solid(group,"Masonry",points)
        fill_top = 3.31
        for zz in (z-1.32,z+1.32):
            p = [(*points[2][:2],zz),(*points[3][:2],zz),
                 (points[3][0],fill_top,zz),(points[2][0],fill_top,zz)]
            face(group,"Foundation",p if zz > z else p[::-1])
    box("Upstream crossing deck","Masonry",(x,3.36,z),(10.02,.24,2.94))
    for zz in (z-1.29,z+1.29):
        box(group,"Foundation",(x,3.75,zz),(9.98,.63,.36))
        box(group,"Masonry",(x,4.10,zz),(10.06,.12,.46))


def waterwheel(x,y,z):
    g = "Mill wheel"
    PIVOTS[g] = (x,y,z)
    n,r = 20,1.83
    for i in range(n):
        a,b = (math.tau*k/n for k in (i,i+1))
        def point(xx,angle,radius):
            return (xx,y+math.sin(angle)*radius,z+math.cos(angle)*radius)
        for xx in (x-.43,x+.43):
            beam(g,"Oak",point(xx,a,r),point(xx,b,r),.18,.19)
        if i%2 == 0:
            beam(g,"Oak",point(x-.43,a,r-.11),point(x+.43,a,r-.11),.20,.40)
        if i%3 == 0:
            for xx in (x-.4,x+.4):
                beam(g,"Oak",(xx,y,z),point(xx,a,r),.14,.19)
    box(g,"Iron",(x,y,z),(1.05,.36,.36))


def bridge():
    g = "Mill footbridge"
    lo,hi,z = .15,8.0,5
    def deck(x):
        return 1.49 + .42*math.sin(math.pi*(x-lo)/(hi-lo))
    def span(a,b,ya,yb,material,width,depth):
        solid("Mill footbridge deck",material,[(a,ya-depth,z-width/2),(b,yb-depth,z-width/2),
                         (b,yb,z-width/2),(a,ya,z-width/2),
                         (a,ya-depth,z+width/2),(b,yb-depth,z+width/2),
                         (b,yb,z+width/2),(a,ya,z+width/2)])
    edges = np.linspace(lo,hi,25)
    for a,b in zip(edges,edges[1:]):
        start,end = a+.004,b-.004
        span(start,end,deck(start)+.092,deck(end)+.092,"Oak",2.58,.184)
    span(-.83,lo+.008,1.46,deck(lo)+.092,"Masonry",2.58,.46)
    span(hi-.008,8.99,deck(hi)+.092,1.52,"Masonry",2.58,.46)
    for zz in (z-.93,z+.93):
        for a,b in zip(edges[::4],edges[4::4]):
            beam(g,"Oak",(a,deck(a)-.19,zz),(b,deck(b)-.19,zz),.23,.29)
    for zz in (z-1.24,z+1.24):
        for x in (lo,.9,3.16,5.19,7.24,hi):
            yy=deck(x)
            box(g,"Masonry",(x,yy+.34,zz),(.4,.96,.42))
            box(g,"Foundation",(x,yy+.87,zz),(.46,.15,.49))
        for a,b in zip((lo,.9,3.16,5.19,7.24),(.9,3.16,5.19,7.24,hi)):
            beam(g,"Oak",(a,deck(a)+.66,zz),(b,deck(b)+.66,zz),.105)
            beam(g,"Oak",(a,deck(a)+.19,zz),(b,deck(b)+.19,zz),.085)
            beam(g,"Oak",(a,deck(a)+.2,zz),(b,deck(b)+.65,zz),.064)
    for x in (.9,7.24):
        for zz in (z-.99,z+.99):
            top = deck(x)-.16
            box(g,"Foundation",(x,(top-1.05)/2,zz),(.56,top+1.05,.64))


def fence(a,b):
    dx,dz=b[0]-a[0],b[1]-a[1]
    length=math.hypot(dx,dz)
    n=math.ceil(length/1.15)
    points = [(a[0]+dx*i/n,a[1]+dz*i/n) for i in range(n+1)]
    wall_run("Stone boundary walls", points, .56, .78)


def wall_run(group, points, width, exposed_height, crest=None):
    sections = []
    for i,(x,z) in enumerate(points):
        a,b = points[max(i-1,0)],points[min(i+1,len(points)-1)]
        dx,dz = b[0]-a[0],b[1]-a[1]
        length = math.hypot(dx,dz)
        sx,sz = -dz/length,dx/length
        sides = [(x+sx*d,z+sz*d) for d in (-width/2,width/2)]
        levels = [float(height(xx,zz)) for xx,zz in sides]
        bottom = min(levels)-.48
        top = max(levels)+exposed_height if crest is None else crest
        bottom = min(bottom,top-.35)
        sections.append([(xx,bottom,zz) for xx,zz in sides] +
                        [(xx,top,zz) for xx,zz in sides])
    for a,b in zip(sections,sections[1:]):
        face(group,"Masonry",[a[0],a[2],b[2],b[0]])
        face(group,"Masonry",[a[1],b[1],b[3],a[3]])
        face(group,"Foundation",[a[2],a[3],b[3],b[2]])
        face(group,"Foundation",[a[0],b[0],b[1],a[1]])
    a,b = sections[0],sections[-1]
    face(group,"Masonry",[a[0],a[1],a[3],a[2]])
    face(group,"Masonry",[b[0],b[2],b[3],b[1]])


def mill_gate():
    group = "Mill gate"
    z = 13.2
    left,right = -16.8,-13.55
    grade = max(float(height(x,z)) for x in (left,right))
    lintel_bottom = grade+2.55
    for x in (left,right):
        ground = float(height(x,z))
        bottom = ground-.46
        stone_top = lintel_bottom-.18
        box(group,"Foundation",(x,(bottom+stone_top)/2,z),(.72,stone_top-bottom,.76))
        box(group,"Masonry",(x,lintel_bottom-.09,z),(.89,.18,.92))
        banner_top = grade+1.74
        zz = z+.405
        beam(group,"Oak",(x-.24,banner_top,zz),(x+.24,banner_top,zz),.05)
        corners = [(x-.18,banner_top-.02,zz),(x-.18,banner_top-.73,zz+.01),
                   (x,banner_top-.62,zz+.016),(x+.18,banner_top-.73,zz+.01),
                   (x+.18,banner_top-.02,zz)]
        for ids in ((0,1,2),(0,2,4),(2,3,4)):
            face(group,"Cloth",[corners[i] for i in ids])
    box(group,"Oak",((left+right)/2,lintel_bottom+.13,z),
        (right-left+.82,.26,.67))
    for side in (-1,1):
        x = left if side==1 else right
        beam(group,"Oak",(x+side*.36,lintel_bottom-.68,z),
             (x+side*.97,lintel_bottom+.02,z),.18)


def quarry_side_retaining_wall():
    # Trace the face of the upper shelf. The retaining run terminates in
    # the slope at both ends and stays clear of the trail east of it.
    points = [(8.05,-10.1),(8.15,-9.35),(8.65,-8.78),(9.5,-8.4),
              (10.4,-8.19),(11.4,-8.02),(12.4,-7.88),(13.25,-7.84),
              (13.8,-8.36),(13.9,-9.48)]
    wall_run("Upper shelf retaining wall",points,.68,.16,crest=3.83)


def landscape():
    for a,b in (((-23,12),(-18.4,13)),((-18.4,13),(-16.8,13.1)),
                ((-13.55,13.5),(-11,14.2)),((-11,14.2),(-5,14.6)),
                ((-5,14.6),(-2.55,13.3)),((-22,-1),(-18,-3)),
                ((-18,-3),(-14,-3.8))):
        fence(a,b)
    mill_gate()
    quarry_side_retaining_wall()
    for x,z,scale in [(-19,-8,1.25),(-22,4,.99),(-19,15,1.02),
                      (-8,15.7,.93),(-3.1,11,.83),(8,-16.0,1.04),(12.6,-15.7,1.18),
                      (21,13,.91),(18,13,.66),(22,-2,1.04),(-14,-12,.78)]:
        pine(x,z,scale)
    for _ in range(42):
        x,z=random.uniform(-22,22),random.uniform(-16,16)
        if abs(x-river(z)) < 1.55 or (abs(x+7)<4 and abs(z+2)<4):
            continue
        if min(float(path_distance(np.array(x),np.array(z),p))-w for p,w in PATHS) < -.3:
            continue
        rock(x,z,random.uniform(.13,.57))
    rock(21,-9,1.25,True)
    herb(12.9,-2.8)
    herb(-18.5,9.5)


def pine(x,z,scale):
    y=float(height(x,z))
    trunk_top = y+5.18*scale
    beam("Pines","Oak",(x,y-.17,z),(x,y+2.15*scale,z),.26*scale)
    beam("Pines","Oak",(x,y+2.05*scale,z),(x,trunk_top,z),.12*scale)
    rotation=random.uniform(0,math.tau)
    for layer in range(8):
        yy=y+(1.27+layer*.47)*scale
        radius=(1.91-layer*.22)*scale
        count=8 if layer < 5 else 6
        for i in range(count):
            angle=rotation+i*math.tau/count+layer*.39+random.uniform(-.15,.15)
            forward=np.array([math.cos(angle),0,math.sin(angle)])
            right=np.array([-forward[2],0,forward[0]])
            root=np.array([x,yy,z])
            length=radius*random.uniform(.82,1.19)
            tip=root+forward*length+[0,-.29*scale,0]
            if layer < 4:
                beam("Pines","Oak",root,root+(tip-root)*.74,.063*scale)
            for offset in (-.11,.17):
                middle=root+forward*(length*.49)+right*(length*offset)
                half_width=length*.29
                face("Pines","Pine needles",
                     [root-right*half_width,tip-right*half_width+[0,-length*.16,0],
                      tip+right*half_width+ [0,length*.17,0],root+right*half_width],
                     [(0,1),(0,0),(1,0),(1,1)])
                face("Pines","Pine needles",
                     [middle-forward*length*.32, tip+[0,-.28*scale,0],
                      tip+[0,.30*scale,0],middle-forward*length*.32+[0,.47*scale,0]],
                     [(0,1),(0,0),(1,0),(1,1)])
    for i in range(4):
        angle=rotation+i*math.pi/4
        side=np.array([math.cos(angle),0,math.sin(angle)])*.34*scale
        a=np.array([x,trunk_top-1.05*scale,z])
        b=np.array([x,trunk_top+.25*scale,z])
        face("Pines","Pine needles",[a-side,b-side,b+side,a+side],[(0,1),(0,0),(1,0),(1,1)])


def rock(x,z,r,ore=False):
    y=float(height(x,z))
    ring=[]
    crown=[]
    for i in range(7):
        a=i*math.tau/7
        rr=r*random.uniform(.69,1.14)
        ring.append((x+math.cos(a)*rr,y-r*.36,z+math.sin(a)*rr))
        crown.append((x+math.cos(a)*rr*.68,y+r*random.uniform(.37,.75),z+math.sin(a)*rr*.7))
    for i,a in enumerate(ring):
        j=(i+1)%7
        face("Rock outcrops","Rock",[a,crown[i],crown[j],ring[j]])
        face("Rock outcrops","Rock",[crown[i],(x,y+r*.86,z),crown[j]])
    if ore:
        peak = np.array([x,y+r*.86,z])
        for i in (0,2,4,6):
            a,b = np.asarray(crown[i]),np.asarray(crown[(i+1)%7])
            normal = np.cross(peak-a,b-a)
            normal *= .012/np.linalg.norm(normal)
            def on_face(along, uphill):
                return (a+(b-a)*along)*(1-uphill)+peak*uphill+normal
            face("Embersteel seam","Ore",[on_face(.36,.08),on_face(.49,.51),
                 on_face(.57,.85),on_face(.70,.55),on_face(.44,.10)])


def herb(x,z):
    y=float(height(x,z))
    for i in range(8):
        a=i*math.tau/8
        side=np.array([math.cos(a),0,math.sin(a)])
        across=np.array([-math.sin(a),0,math.cos(a)])*.075
        base=np.array([x,y+.015,z])
        mid=base+side*.23+[0,.18,0]
        tip=base+side*.5+[0,.25,0]
        face("Gathering herbs","Herb",[base,mid-across,tip,mid+across])
        end=base+side*.19+[0,random.uniform(.4,.66),0]
        beam("Gathering herbs","Herb",base,end,.035)
        box("Gathering herbs","Flower",end,(.12,.13,.12),a)


def write_glb():
    doc = {"asset":{"version":"2.0","generator":"Omnirigin Hearthbank parcel"},
           "scene":0,"scenes":[{"name":"Hearthbank mill crossing","nodes":[]}],
           "nodes":[],"meshes":[],"materials":[],"images":[],"textures":[],
           "samplers":[{"wrapS":10497,"wrapT":10497}],"accessors":[],"bufferViews":[]}
    buffer=bytearray()
    def view(data, target=None):
        buffer.extend(b"\0"*((-len(buffer))%4))
        entry={"buffer":0,"byteOffset":len(buffer),"byteLength":len(data)}
        if target:
            entry["target"]=target
        buffer.extend(data)
        doc["bufferViews"].append(entry)
        return len(doc["bufferViews"])-1
    solid_colors={"Window":[.025,.034,.038,1],"Iron":[.12,.105,.083,1],
                  "Cloth":[.35,.10,.066,1],"Herb":[.11,.28,.065,1],
                  "Flower":[.35,.17,.48,1],"Ore":[.7,.35,.075,1]}
    ids={}
    for name in dict.fromkeys(mat for _,mat in GROUPS):
        pbr={"metallicFactor":0,"roughnessFactor":.88}
        if name in solid_colors:
            pbr["baseColorFactor"]=solid_colors[name]
        else:
            pixels=ground_texture() if name=="Terrain" else TILES[name]
            stream=BytesIO()
            image = Image.fromarray(np.clip(pixels,0,255).astype(np.uint8))
            if image.mode == "RGBA":
                image.save(stream,format="PNG")
            else:
                image.save(stream,format="JPEG",quality=90)
            mime = "image/png" if image.mode == "RGBA" else "image/jpeg"
            doc["images"].append({"name":name,"bufferView":view(stream.getvalue()),"mimeType":mime})
            doc["textures"].append({"source":len(doc["images"])-1,"sampler":0})
            pbr["baseColorTexture"]={"index":len(doc["textures"])-1}
        if name=="Stream":
            pbr["roughnessFactor"]=.34
        material={"name":name,"pbrMetallicRoughness":pbr,
                  "doubleSided":name in {"Cloth","Herb","Pine needles","Wheel wake"}}
        if name=="Wheel wake":
            material["alphaMode"]="BLEND"
        if name=="Pine needles":
            material.update(alphaMode="MASK",alphaCutoff=.48)
        ids[name]=len(doc["materials"])
        doc["materials"].append(material)
    def accessor(array, kind, target=34962):
        array=np.asarray(array,dtype="<f4")
        entry={"bufferView":view(array.tobytes(),target),"componentType":5126,
               "count":len(array),"type":kind}
        if kind in ("SCALAR", "VEC3"):
            entry.update(min=array.min(axis=0).tolist(),max=array.max(axis=0).tolist())
        doc["accessors"].append(entry)
        return len(doc["accessors"])-1
    for group in dict.fromkeys(group for group,_ in GROUPS):
        primitives=[]
        pivot=PIVOTS.get(group,(0,0,0))
        for (part,material),data in GROUPS.items():
            if group != part:
                continue
            array=np.asarray(data)
            primitives.append({"material":ids[material],"attributes":{
                "POSITION":accessor(array[:,:3]-pivot,"VEC3"),"NORMAL":accessor(array[:,3:6],"VEC3"),
                "TEXCOORD_0":accessor(array[:,6:],"VEC2")}})
        node={"name":group,"mesh":len(doc["meshes"])}
        if group in {"Terraced terrain","Mill steps","Upstream crossing deck","Mill footbridge deck"}:
            node["extras"]={"collision":"floor"}
        if group in {"Watermill","Pines","Mill footbridge","Upstream stone crossing",
                     "Stone boundary walls","Mill gate","Upper shelf retaining wall","Rock outcrops"}:
            node["extras"]={"collision":"solid"}
        if group in PIVOTS:
            node["translation"]=pivot
        doc["nodes"].append(node)
        doc["scenes"][0]["nodes"].append(len(doc["nodes"])-1)
        doc["meshes"].append({"name":group,"primitives":primitives})
    wheel_node = next(i for i,node in enumerate(doc["nodes"]) if node["name"]=="Mill wheel")
    duration = 12
    times = accessor(np.linspace(0,duration,5)[:,None],"SCALAR",None)
    rotations = accessor([(math.sin(theta/2),0,0,math.cos(theta/2))
                          for theta in np.linspace(0,-math.tau,5)],"VEC4",None)
    doc["animations"] = [{"name":"Mill wheel revolution",
                          "samplers":[{"input":times,"output":rotations,"interpolation":"LINEAR"}],
                          "channels":[{"sampler":0,"target":{"node":wheel_node,"path":"rotation"}}]}]
    buffer.extend(b"\0"*((-len(buffer))%4))
    doc["buffers"]=[{"byteLength":len(buffer)}]
    raw=json.dumps(doc,separators=(",",":")).encode()
    raw+=b" "*((-len(raw))%4)
    OUTPUT.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(raw)+len(buffer))
                       +struct.pack("<I4s",len(raw),b"JSON")+raw
                       +struct.pack("<I4s",len(buffer),b"BIN\0")+buffer)
    print(f"{OUTPUT.name}: {sum(map(len,GROUPS.values()))//3:,} triangles, "
          f"{len(doc['meshes'])} meshes, {len(GROUPS)} primitives, "
          f"{len(doc['images'])} embedded textures, {OUTPUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    terrain()
    mill()
    upstream_crossing()
    bridge()
    landscape()
    write_glb()
