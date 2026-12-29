"""Measures three solids as distance fields, so the web page can flow from one to the next: the D, a plain mango
with his outline (no face, no tail) and his empty coat.
Run from manguibot/source/morph/: Blender --factory-startup -b -P bake_fields.py -- ../../3d/blender/logo-d.blend ../../3d/blender/manguibot.blend ."""
import bpy,sys,json,os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
logo,mascot,out=map(os.path.abspath,sys.argv[-3:])
STEP=.0175; LO=np.array([-.56,-.60,-.07]); N=np.ceil((np.array([.56,.60,1.03])-LO)/STEP).astype(int)+1; BAND=.24
def solid(names):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); T=[]
    for n in names:
        o=bpy.data.objects[n]; e=o.evaluated_get(dg); m=e.to_mesh(); V=[e.matrix_world@v.co for v in m.vertices]; T.append(BVHTree.FromPolygons(V,[p.vertices[:] for p in m.polygons]))
    return T
ax=[LO[i]+STEP*np.arange(N[i]) for i in range(3)]
def field(trees):
    """distance to the outside surface; inside is negative. Inside = no way out along any of 14 directions"""
    D=[Vector(d).normalized() for d in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]+[(a,b,c) for a in(1,-1) for b in(1,-1) for c in(1,-1)]]
    F=np.empty(N[::-1],np.float32)
    for k,z in enumerate(ax[2]):
        for j,y in enumerate(ax[1]):
            for i,x in enumerate(ax[0]):
                p=Vector((x,y,z)); d=min(t.find_nearest(p)[3] for t in trees); ins=False
                ins=all(any(t.ray_cast(p,q)[0] is not None for t in trees) for q in D) if kind=="body" else parity(trees[0],p)
                F[k,j,i]=-d if ins else d
    return F
def crossings(t,p,d):
    n=0; q=p.copy()
    while True:
        h=t.ray_cast(q,d)
        if h[0] is None: return n%2
        n+=1; q=h[0]+d*1e-5
WAYS=[Vector(d).normalized() for d in ((.0123,.9998,.0171),(.61,.37,-.70),(-.43,.29,.85))]
def parity(t,p): return sum(crossings(t,p,d) for d in WAYS)>=2
def soften(F,s):
    """a light blur, so measuring noise does not show on the glossy skin"""
    k=np.exp(-.5*(np.arange(-3,4)/s)**2); k/=k.sum()
    for x in range(F.ndim): F=np.apply_along_axis(lambda v:np.convolve(np.pad(v,3,mode="edge"),k,"valid"),x,F)
    return F
bpy.ops.wm.open_mainfile(filepath=logo); kind="d"
U=.95/3.28; me=bpy.data.objects["D_Body"].data; A=field([BVHTree.FromPolygons([Vector((v.co.x*U,v.co.y*U,(v.co.z+2.16)*U)) for v in me.vertices],[p.vertices[:] for p in me.polygons])])
bpy.ops.wm.open_mainfile(filepath=mascot); r=bpy.data.objects["Mascot_Rig"]; r.animation_data_clear()
for b in r.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update(); kind="body"; T=solid(["Mascot_Hoodie_Shell","Mascot_Screen_Core"]); B=field(T); kind="coat"; H=field(T[:1])
# the cloth is thinner than the grid; it is thickened, mostly at the back where nobody sees it
t=np.clip((ax[1]+.1)/.3,0,1); H-=(.009+.015*t*t*(3-2*t))[None,:,None]
# half width at every height, as one smooth curve with no trace of the visor's rim
zs,ws=[],[]
for k in range(N[2]):
    v=B[k].min(0); i=np.where(v<0)[0]
    if len(i): b=i[-1]; zs.append(ax[2][k]); ws.append(ax[0][b]+STEP*v[b]/(v[b]-v[b+1]))
zs,ws=np.array(zs),np.array(ws); pole=lambda a,b:zs[a]-ws[a]**2*(zs[b]-zs[a])/(ws[b]**2-ws[a]**2); bottom,top=pole(0,1),pole(-1,-2); cap=lambda z:(z-bottom)*(top-z)
fit=np.polynomial.Chebyshev.fit(zs,ws**2/cap(zs),7,domain=[bottom,top]); half=lambda z:np.sqrt(np.maximum(cap(z)*fit(z),0)); DEEP=1.065
print("MANGO from",round(bottom,3),"to",round(top,3),"fit off by at most",round(float(abs(half(zs)-ws).max()),4))
t=np.linspace(0,np.pi,121); hz=(bottom+top)/2-(top-bottom)/2*np.cos(t); hw=half(hz); around=np.linspace(0,2*np.pi,160,endpoint=False)
V=[(w*np.cos(a),DEEP*w*np.sin(a),z) for z,w in zip(hz,hw) for a in around]; P=[(r*160+a,r*160+(a+1)%160,(r+1)*160+(a+1)%160,(r+1)*160+a) for r in range(120) for a in range(160)]
tree=BVHTree.FromPolygons(V,P); C=np.empty_like(B); w2=np.maximum(half(ax[2]),1e-6)
for k,z in enumerate(ax[2]):
    for i,y in enumerate(ax[1]):
        for h,x in enumerate(ax[0]): C[k,i,h]=tree.find_nearest((x,y,z))[3]*(-1 if x*x+(y/DEEP)**2<w2[k]**2 and bottom<z<top else 1)
# behind the opening the coat is lined with the mango's own skin, tail included, so its back never tears while it opens
wall=np.maximum(B,-(C+.05)); front=np.clip((.06-ax[1][None,:]-.2*np.clip((ax[2][:,None]-.82)/.05,0,1))/.12,0,1)[:,:,None]; H=np.minimum(H,wall+.3*front)
q=lambda F:(np.clip(F/BAND,-1,1)*32767).astype("<i2").tobytes()
open(out+"/fields.bin","wb").write(q(A)+q(soften(C,1.0))+q(soften(H,.7)))
json.dump({"n":N.tolist(),"lo":LO.tolist(),"step":STEP,"band":BAND},open(out+"/fields.json","w"))
print("BAKE",N,"inside: D",int((A<0).sum()),"mango",int((C<0).sum()),"coat",int((H<0).sum()),"coat after softening",int((soften(H,.7)<0).sum()))
