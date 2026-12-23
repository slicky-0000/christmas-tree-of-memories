"""Generate the pine's 3D twigs, sparkling garlands and burst vectors.

Coordinates use the tree's axis as the origin, y down. Each 16-byte record
carries three signed coordinates, RGB, diameter, material, phase, a unit
launch vector with a slight outward bias, and the particle's speed.
"""
from math import sin, cos, pi, sqrt, tau
from pathlib import Path
from random import Random
import struct
from collections import Counter
import json

ASSETS = Path(__file__).resolve().parents[1]/'docs'/'assets'
rng=Random(12252026)
rnd,uniform,pick=rng.random,rng.uniform,rng.choice
WOOD, BODY, GREEN, GOLD, BULB, FIREFLY, HALO, RED = range(8)
dark=['0b4936','105039','095940','0a6141','124438','125a42','164d37']
green=['0e9b68','17a76a','10bd7b','15a975','42d57b','5cc779','35dd97','3ea45d','26ac79','7deb9f','0c814f']
blue=['9bffd6','a9fac2','caffd8','f7ffc7','99f185','75efbf']
gold=['fff7c8','ffda7c','faac43','fff3a0','fff7c9','ffc569','ffce75']
colors={h:tuple(bytes.fromhex(h)) for h in dark+green+blue+gold}
rows=[]
record=struct.Struct('<hhhBBBBBBBBBB')
def byte(n):
    return min(255,max(0,round(n)))
def dot(x,y,z,color,size,material,brightness=1):
    rgb=colors.get(color) or tuple(bytes.fromhex(color))
    # Nearly spherical, with a broader spread on outer boughs.
    a=uniform(0,tau);b=uniform(-1,1);s=sqrt(1-b*b)
    xx,yy,zz=s*cos(a)+x*.0017,b+(y-500)*.0014,s*sin(a)+z*.0017
    k=126/max(.01,sqrt(xx*xx+yy*yy+zz*zz))
    speed=rnd()**.58
    rows.append((material,record.pack(round(x*24),round(y*24),round(z*24),
        *(byte(n*brightness) for n in rgb),byte(size*16),material,byte(255*rnd()),
        byte(128+xx*k),byte(128+yy*k),byte(128+zz*k),byte(255*speed))))
def branch_point(angle,dist,y,side=0):
    return sin(angle)*dist+side*cos(angle),y,cos(angle)*dist-side*sin(angle)

# A warm, thin trunk is visible between emerging whorls.
for j in range(1400):
    t=rnd();a=uniform(0,tau);r=1.1+11*t*t
    dot(*branch_point(a,r,109+t*811),pick(['815033','b17541','7d5b36','b69450','563623']),uniform(1.5,4.6),WOOD,.8)
# Radial limbs, each with smaller alternating sprays. Curved ends lift at
# their tips. Foliage does not sit on the surface of a single solid cone.
for tier in range(16):
    f=(tier/15)**1.12
    y0=106+674*f
    R=14+335*(f**.94)
    arms=8+round(16*f)
    baseAngle=tier*2.399963
    for arm in range(arms):
        angle=baseAngle+(arm+uniform(-.155,.155))*tau/arms
        length=R*uniform(.89,1.045)
        lean=uniform(-.165,.165)
        fall=(25+72*f)*uniform(.93,1.15)
        dy=uniform(-4,5)*(1+f)
        def pos(t,side=0,lift=0):
            height=y0+dy+fall*(1.15*t-.15*t*t+.127*sin(pi*t))+lift
            return branch_point(angle+lean*t,length*t,height,side)
        segments=9+int(length/11)
        for j in range(segments):
            t=.07+.93*(j+rnd())/segments
            size=(.38+.62*(1-t)**.5)*(.25+.75*f**.58)
            p=pos(t); lightness=uniform(.57,.94)
            dot(*p,pick(dark),uniform(2.8,6.4)*size+1,BODY,lightness)
            # Delicate fans of small needles on either side of the spine.
            sign=1 if j%2==0 else -1
            fanLength=uniform(18,55)*size
            lift=uniform(-26,21)*size
            n=6+round(4*f)
            for k in range(n):
                s=(k+rnd())/n
                u=min(1.055,t+.125*s*(1.14-t))
                a,b,c=pos(u,sign*fanLength*s,lift*s)
                spread=(1.25+size*4.5)*(1.1-.37*s)
                x=a+rng.gauss(0,spread);y=b+rng.gauss(0,spread);z=c+rng.gauss(0,spread)
                if k%3==0:
                    dot(x,y,z,pick(dark),uniform(2.1,5.6),BODY,uniform(.66,1.1))
                else:
                    col=rnd()
                    tint=pick(green) if col<.91 else pick(blue) if col<.984 else pick(gold)
                    dot(x,y,z,tint,uniform(.84,2.9)*(.82+.21*t),GREEN,lightness*uniform(.61,1.34))
            if rnd()<.082:
                dot(*p,pick(blue),uniform(1.3,3.2),FIREFLY,.85)
# A few looser points preserve a soft, luminous outline during rotation.
for i in range(5300):
    t=sqrt(rnd());a=uniform(0,tau)
    dist=(9+331*t)*rng.gauss(.93,.112)
    xyz=branch_point(a,dist,112+766*t+rng.gauss(0,14))
    color=pick(gold) if rnd()<.24 else pick(green if rnd()<.86 else blue)
    dot(*xyz,color,uniform(.75,2.85),HALO,uniform(.55,1.15))

# Strands of warm fairy lights. Each follows a helix and sags between hooks.
def wire(t):
    a=t*6.65*tau+.3
    r=27+329*t
    y=142+721*t+(.4+.6*t)*(9*sin(a*3.0)+5*sin(a*2.0+.6))
    return branch_point(a,r,y)
for i in range(3800):
    t=((i+rnd())/3800)**.66
    x,y,z=wire(t)
    spray=1.1 if i%4 else 5.6
    dot(x+rng.gauss(0,spray),y+rng.gauss(0,spray),z+rng.gauss(0,spray),pick(gold),uniform(.72,2.22),GOLD)
for i in range(178):
    t=((i+.3)/178)**.66
    dot(*wire(t),pick(['ffe7a5','ffdb7f','fff2b8','ffe4a2']),uniform(3.8,6.1),BULB)
for i in range(370):
    t=sqrt(rnd());a=uniform(0,tau)
    dot(*branch_point(a,(12+343*t)*uniform(.58,1.045),116+t*762),pick(gold+gold+blue),uniform(1.85,4.3),FIREFLY)

# Place 50 photos in staggered rings. Similar shots sit on different tiers.
# Intentionally preserve *every* entry, even when source filenames repeat.
photo_ids=[22,4,30,8,15,3,44,17,10,47,2,28,16,5,39,1,11,24,42,9,32,20,50,37,23,46,40,21,33,19,14,7,48,38,12,29,41,34,43,26,18,49,13,31,25,27,36,45,6,35]
assert sorted(photo_ids)==list(range(1,51))
props=[]
def add(kind,angle,y,radius,size,drop,tilt=0):
    x,y,z=branch_point(angle,radius,y)
    props.append([kind,*[round(v,3) for v in (x,y,z,size,drop,tilt,rnd(),uniform(0,tau),uniform(.58,1.38))]])
index=0
for k,(num,y,offset) in enumerate(zip([2,3,4,6,7,8,9,11],[245,332,416,501,593,684,774,860],[.20,.59,.05,.42,.86,.48,.12,.61])):
    r=(y-105)*.445+24
    for i in range(num):
        a=(i+offset)*tau/num
        # Natural variety in hang height, slight rotation, and warm bulbs in gaps.
        add(photo_ids[index],a,y+uniform(-6,6),r,49.2+1.57*k+uniform(-1.4,1.6),uniform(14,24),uniform(-.16,.16))
        index+=1
        add(-1-(i+k*2)%3 if i%4!=0 else -1,a+tau*.5/num,y+uniform(-17,10),r-9,uniform(21,29)+k*.5,uniform(9,23))
        if k>0:
            add(pick([-1,-1,-2,-2,-3]),a+tau*.28/num,y-46+uniform(-4,4),r-31,uniform(12,21),uniform(8,17))
for i in range(4):
    add(-1-i%2,i*pi*.5+.35,171+i%2*14,41,17.4,10)

# Alternate red lamps around the entire pine, on a second loose spiral.
for i in range(224):
    t=((i+.42)/224)**.82
    a=t*5.2*tau+1.82
    r=27+331*t
    y=148+710*t+9*sin(a*2.0)+uniform(-12,12)
    dot(*branch_point(a,r+uniform(-5,10),y),pick(['ff1426','ff3039','ff4d48']),uniform(6.8,9.3),RED)

# Group by material to avoid overdraw from the dim particles, then randomize
# inside groups. A reduced-density reader can subsample all heights uniformly.
rng.shuffle(rows)
rows.sort(key=lambda a:a[0])
ASSETS.mkdir(parents=True,exist_ok=True)
data=b''.join(row[1] for row in rows)
(ASSETS/'pine.bin').write_bytes(data)
(ASSETS/'decor.json').write_text(json.dumps(props,separators=(',',':')),encoding='utf8')
print('Particle count:',len(rows),'Bytes:',len(data),'Ornaments:',len(props))
print('By material',Counter(k for k,b in rows))
