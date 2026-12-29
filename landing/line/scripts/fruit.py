# fruit.py what px samples : one picture of real looking fruit with a see-through ground
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix
what,px,samples=sys.argv[sys.argv.index('--')+1:][:3]; px=int(px); samples=int(samples); out=os.environ['S']+'/line2/fruit/'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.cycles.device='CPU'; sc.render.threads_mode='FIXED'; sc.render.threads=5; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'
random.seed(4)
def mat(name,color,rough=.4,sss=0,coat=0,build=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough; b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Scale'].default_value=.12; b.inputs['Coat Weight'].default_value=coat
    if build: build(m.node_tree,b)
    return m
def noise(t,scale,detail=4,co='Object'):
    c=t.nodes.new('ShaderNodeTexCoord'); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; t.links.new(c.outputs[co],n.inputs['Vector']); return n
def ramp(t,fac,stops):
    r=t.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for x,(p,c) in zip(e,stops): x.position=p; x.color=(*c,1)
    t.links.new(fac,r.inputs['Fac']); return r.outputs['Color']
def bump(t,b,h,k,d=.02):
    n=t.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value=k; n.inputs['Distance'].default_value=d; t.links.new(h,n.inputs['Height']); t.links.new(n.outputs['Normal'],b.inputs['Normal'])
def obj(name,bm,m,smooth=True):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); o.data.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def turned(name,row,m,seg=64):
    bm=bmesh.new(); rings=[]
    for r,z in row: rings.append([bm.verts.new((r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z)) for i in range(seg)])
    for a,b in zip(rings,rings[1:]):
        for i in range(seg): bm.faces.new((a[i],a[(i+1)%seg],b[(i+1)%seg],b[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return obj(name,bm,m)
def ball(name,r,m,scale=(1,1,1),seg=64):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=r); o=obj(name,bm,m); o.scale=scale; return o
def group(name,parts,at=(0,0,0),turn=(0,0,0),size=1):
    e=bpy.data.objects.new(name,None); sc.collection.objects.link(e)
    for p in parts: p.parent=e
    e.location=at; e.rotation_euler=turn; e.scale=(size,)*3; return e
green=(.07,.22,.02)
def leafy(m,n,r,z,up=.25,w=.09):
    ps=[]
    for i in range(n):
        bm=bmesh.new(); a=2*math.pi*i/n+random.uniform(-.2,.2); L=r*random.uniform(.85,1.15); K=8; L1=[];L2=[]
        for k in range(K+1):
            u=k/K; ww=w*math.sin(math.pi*min(1,u*.86+.14))**.8*(1-u*.2); x=L*u; zz=up*u*(1-u)*2-.10*u*u
            L1.append(bm.verts.new((x,-ww,zz+.03*abs(ww)))); L2.append(bm.verts.new((x,ww,zz+.03*abs(ww))))
        for k in range(K): bm.faces.new((L1[k],L1[k+1],L2[k+1],L2[k]))
        o=obj('leaf',bm,m); o.location=(0,0,z); o.rotation_euler=(0,0,a); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.012; ps.append(o)
    return ps
def strawberry():
    def sk(t,b):
        n=noise(t,3); c=t.nodes.new('ShaderNodeTexCoord'); s=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(c.outputs['Object'],s.inputs[0]); a=t.nodes.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.55; a.inputs[2].default_value=.42; t.links.new(s.outputs[2],a.inputs[0]); t.links.new(ramp(t,a.outputs[0],[(0,(.55,.004,.006)),(.6,(.72,.012,.01)),(.86,(.78,.05,.02)),(1,(.85,.42,.2))]),b.inputs['Base Color'])
    red=mat('red',(.7,.01,.01),.28,.18,.5,sk); prof=[(math.sin(math.pi*u)**.72*(.62-.24*(1-u)**1.2+.0),-1+1.55*u) for u in [i/40 for i in range(41)]]; prof=[(max(.001,r*(0.55+.62*((z+1)/1.55))),z) for r,z in prof]; body=turned('b',prof,red,96); me=body.data
    def rad(z):
        for (r1,z1),(r2,z2) in zip(prof,prof[1:]):
            if z1<=z<=z2: return r1+(r2-r1)*(z-z1)/(z2-z1+1e-9)
        return 0
    spots=[]; z=-.86; row=0
    while z<.42:
        r=rad(z); n=max(3,int(2*math.pi*r/.21)); spots+=[(r,z,2*math.pi*(i+.5*(row%2))/n) for i in range(n)]; z+=.115; row+=1
    pts=[Vector((r*math.cos(a),r*math.sin(a),z)) for r,z,a in spots]
    for v in me.vertices:
        d=min((v.co-p).length for p in pts)
        if d<.075: v.co-=v.co.normalized()*.03*(1-(d/.075)**2)
    seed=mat('seed',(.75,.5,.12),.35); ss=[]
    for p in pts:
        o=ball('s',.021,seed,(.75,.5,1.25),12); o.location=p*.985; o.rotation_euler=p.to_track_quat('Y','Z').to_euler(); ss.append(o)
    lf=mat('calyx',(.09,.3,.03),.5); stem=turned('st',[(.03,.5),(.026,.72),(.034,.78)],lf,12)
    return [body,stem,*ss,*leafy(lf,9,.46,.53)]
def peel(name,c1,c2,rough=.33):
    def f(t,b): n=noise(t,2,2); t.links.new(ramp(t,n.outputs[0],[(.3,c1),(.7,c2)]),b.inputs['Base Color']); d=noise(t,34,2); bump(t,b,d.outputs[0],.35,.012)
    return mat(name,c1,rough,.12,.35,f)
def orange():
    p=peel('orange',(.92,.27,.008),(.96,.36,.015)); row=[(max(.001,math.sin(math.pi*u)*.7),-math.cos(math.pi*u)*.66-(-.05*math.exp(-((1-u)/.05)**2)+0)) for u in [i/60 for i in range(61)]]; row=[(r,z-(.07*math.exp(-(r/.12)**2) if z>0 else 0)) for r,z in row]; b=turned('o',row,p,96); st=turned('t',[(.045,.585),(.05,.6),(.03,.615)],mat('nub',(.16,.24,.05),.7),10); return [b,st]
def cut(c1,c2,pulp,n=10,R=.7):
    # half a citrus, its face up
    p=peel('peel',c1,c2); half=turned('h',[(max(.001,R*math.sin(math.pi/2*u)),-R*.95*math.cos(math.pi/2*u)) for u in [i/30 for i in range(31)]],p,96); pith=turned('p',[(.001,.004),(R*.985,.004),(R*.985,.0)][::-1],mat('pith',(.93,.8,.55),.6),96); ps=[half,pith]
    def f(t,b): c=t.nodes.new('ShaderNodeTexCoord'); m=t.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value=(3,14,3); nn=t.nodes.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value=3; t.links.new(c.outputs['Object'],m.inputs[0]); t.links.new(m.outputs[0],nn.inputs['Vector']); t.links.new(ramp(t,nn.outputs[0],[(.3,pulp[0]),(.7,pulp[1])]),b.inputs['Base Color']); bump(t,b,nn.outputs[0],.4,.02)
    pm=mat('pulp',pulp[0],.16,.35,.8,f)
    for i in range(n):
        bm=bmesh.new(); a=math.pi/n*.88; r0,r1=.07*R/.7,R*.87; pts=[(r0,0)]+[(r1*math.cos(-a+2*a*k/10)-(0.05 if k in(0,10) else 0),r1*math.sin(-a+2*a*k/10)*.95) for k in range(11)]; lo=[bm.verts.new((x,y,.0)) for x,y in pts]; hi=[bm.verts.new((x,y,.022)) for x,y in pts]; bm.faces.new(hi)
        for k in range(len(pts)): bm.faces.new((lo[k],lo[(k+1)%len(pts)],hi[(k+1)%len(pts)],hi[k]))
        o=obj('w',bm,pm,False); o.rotation_euler=(0,0,2*math.pi*i/n); v=o.modifiers.new('b','BEVEL'); v.width=.02; v.segments=3; ps.append(o)
    return ps
def avocado(pit):
    N=56; prof=lambda t:(.62+.0*t)
    def shape(a): # outline, a from the narrow end
        x=math.cos(a); r=.60+.07*math.cos(a)-.0; w=(.52-.15*x-.03*math.cos(2*a)); return (x*.86,math.sin(a)*w)
    skin=mat('skin',(.02,.055,.012),.42,0,.3,lambda t,b:(bump(t,b,noise(t,26,3).outputs[0],.6,.02),t.links.new(ramp(t,noise(t,9).outputs[0],[(.3,(.012,.035,.01)),(.75,(.05,.12,.02))]),b.inputs['Base Color'])))
    bm=bmesh.new(); K=16; rings=[]
    for k in range(K+1):
        u=k/K*math.pi/2; rings.append([bm.verts.new((shape(2*math.pi*i/96)[0]*math.cos(u)**.8 if k<K else 0,shape(2*math.pi*i/96)[1]*math.cos(u)**.8 if k<K else 0,-.5*math.sin(u))) for i in range(96)])
    for a,b in zip(rings,rings[1:]):
        for i in range(96): bm.faces.new((a[i],a[(i+1)%96],b[(i+1)%96],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); sh=obj('sh',bm,skin); ps=[sh]
    bm=bmesh.new(); cl=bm.loops.layers.float_color.new('c'); rs=[]; stops=[1,.97,.9,.7,.45,.2,.02]; cols=[(.05,.13,.015),(.24,.42,.04),(.5,.62,.09),(.78,.76,.22),(.86,.78,.3),(.88,.8,.33),(.88,.8,.33)]
    for s in stops: rs.append([bm.verts.new((shape(2*math.pi*i/96)[0]*s-(1-s)*.18,shape(2*math.pi*i/96)[1]*s,.002-(.0 if s>.45 else (0 if pit else .24*(1-(s/.45)**2)**.5)))) for i in range(96)])
    for k,(a,b) in enumerate(zip(rs,rs[1:])):
        for i in range(96):
            f=bm.faces.new((a[i],a[(i+1)%96],b[(i+1)%96],b[i]))
            for l,c in zip(f.loops,(cols[k],cols[k],cols[k+1],cols[k+1])): l[cl]=(*c,1)
    bm.faces.new(rs[-1])
    def f(t,b): v=t.nodes.new('ShaderNodeVertexColor'); v.layer_name='c'; t.links.new(v.outputs[0],b.inputs['Base Color']); bump(t,b,noise(t,12).outputs[0],.12,.02)
    ps.append(obj('flesh',bm,mat('flesh',(.8,.75,.25),.36,.25,.25,f)))
    if pit: o=ball('pit',.285,mat('pit',(.2,.07,.02),.3,0,.5,lambda t,b:t.links.new(ramp(t,noise(t,5).outputs[0],[(.35,(.13,.04,.012)),(.7,(.3,.12,.035))]),b.inputs['Base Color'])),(1,1,.95)); o.location=(-.17,0,.05); ps.append(o)
    return ps
def berry():
    def f(t,b): n=noise(t,5); t.links.new(ramp(t,n.outputs[0],[(.32,(.02,.03,.13)),(.72,(.12,.18,.42))]),b.inputs['Base Color']); t.links.new(ramp(t,n.outputs[0],[(.3,(.3,)*3),(.7,(.75,)*3)]),b.inputs['Roughness'])
    m=mat('blue',(.04,.06,.2),.5,0,.1,f); row=[(max(.001,.36*math.sin(math.pi*u)),-.33*math.cos(math.pi*u)) for u in [i/40 for i in range(41)]]; row=[(r,z-(.09*math.exp(-(r/.1)**4) if z>0 else 0)) for r,z in row]; b=turned('bb',row,m,48); crown=[]
    for i in range(5):
        bm=bmesh.new(); a=2*math.pi*i/5; p=[bm.verts.new(v) for v in ((.09,-.055,.30),(.09,.055,.30),(.165,0,.375))]; bm.faces.new(p); o=obj('c',bm,m); o.rotation_euler=(0,0,a); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.015; crown.append(o)
    return [b,*crown]
def banana(bend=1):
    def f(t,b):
        c=t.nodes.new('ShaderNodeUVMap'); s=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(c.outputs[0],s.inputs[0]); col=ramp(t,s.outputs[0],[(0,(.12,.09,.02)),(.05,(.42,.42,.05)),(.16,(.88,.58,.03)),(.9,(.9,.6,.035)),(.965,(.55,.42,.05)),(1,(.03,.02,.01))]); mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; sp=noise(t,9,5); rr=t.nodes.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position=.66; rr.color_ramp.elements[1].position=.72; t.links.new(sp.outputs[0],rr.inputs[0]); t.links.new(rr.outputs[0],mx.inputs[0]); t.links.new(col,mx.inputs[6]); mx.inputs[7].default_value=(.3,.14,.02,1); t.links.new(mx.outputs[2],b.inputs['Base Color'])
    m=mat('ban',(.9,.6,.03),.42,.08,.15,f); bm=bmesh.new(); uv=bm.loops.layers.uv.new('u'); K=48; rs=[]
    for k in range(K+1):
        u=k/K; a=-1.05+2.1*u*bend; R=1.12; c=Vector((R*math.sin(a),0,-R*math.cos(a)+R)); w=.235*min(1,(u/.22)**.55 if u<.22 else 1)*min(1,((1-u)/.13)**.6 if u>.87 else 1); w=max(w,.052 if u<.5 else .045); tan=Vector((math.cos(a),0,math.sin(a))); nor=Vector((-math.sin(a),0,math.cos(a))); rs.append([bm.verts.new(c+nor*(w*math.cos(2*math.pi*i/40))*(1+.05*abs(math.cos(2.5*2*math.pi*i/40)))+Vector((0,1,0))*(w*math.sin(2*math.pi*i/40))*(1+.05*abs(math.cos(2.5*2*math.pi*i/40)))) for i in range(40)])
    for k,(a,b) in enumerate(zip(rs,rs[1:])):
        for i in range(40):
            f2=bm.faces.new((a[i],a[(i+1)%40],b[(i+1)%40],b[i]))
            for l,u in zip(f2.loops,(k,k,k+1,k+1)): l[uv].uv=(u/K,i/40)
    bm.faces.new(rs[0]); bm.faces.new(rs[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return [obj('ban',bm,m)]
def watermelon():
    # a wedge standing on its rind
    A=.62; R=1; T=.2; bm=bmesh.new(); cl=bm.loops.layers.float_color.new('c'); stops=[0.02,.5,.8,.875,.9,.955,1]; cols=[(.86,.05,.05),(.85,.045,.05),(.86,.1,.08),(.9,.45,.3),(.86,.85,.6),(.6,.72,.3),(.03,.14,.02)]; n=40
    def grid(y):
        return [[bm.verts.new((s*R*math.sin(-A+2*A*i/n),y,-s*R*math.cos(-A+2*A*i/n))) for i in range(n+1)] for s in stops]
    g=[grid(-T),grid(T)]
    for q in g:
        for k in range(len(stops)-1):
            for i in range(n):
                f=bm.faces.new((q[k][i],q[k][i+1],q[k+1][i+1],q[k+1][i]))
                for l,c in zip(f.loops,(cols[k],cols[k],cols[k+1],cols[k+1])): l[cl]=(*c,1)
    a,b=g
    for i in range(n):
        f=bm.faces.new((a[-1][i],a[-1][i+1],b[-1][i+1],b[-1][i])); d=(.02,.1,.015) if (i//3)%2 else (.09,.27,.05)
        for l in f.loops: l[cl]=(*d,1)
    for i in (0,n):
        for k in range(len(stops)-1):
            f=bm.faces.new((a[k][i],a[k+1][i],b[k+1][i],b[k][i]))
            for l,c in zip(f.loops,(cols[k],cols[k+1],cols[k+1],cols[k])): l[cl]=(*c,1)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    def fn(t,b): v=t.nodes.new('ShaderNodeVertexColor'); v.layer_name='c'; t.links.new(v.outputs[0],b.inputs['Base Color']); bump(t,b,noise(t,20,5).outputs[0],.3,.02)
    ps=[obj('wm',bm,mat('wm',(.9,.05,.05),.25,.2,.4,fn),False)]; sd=mat('sd',(.02,.012,.008),.2,0,.6)
    for r,a2 in [(.45,-.25),(.47,.24),(.62,-.42),(.63,0),(.62,.4),(.74,-.2),(.75,.2)]:
        o=ball('sd',.034,sd,(.62,.35,1.1),16); o.location=(r*math.sin(a2),-T,-r*math.cos(a2)); o.rotation_euler=(0,-a2,0); ps.append(o)
    return ps
scenes={
 'strawberry':lambda:[group('a',strawberry(),(-.42,0,.62),(1.95,.25,.35),1),group('b',strawberry(),(.62,.22,.60),(1.75,-.3,-1.0),.95),group('c',strawberry(),(.3,-.72,.52),(2.1,.1,.9),.82)],
 'orange':lambda:[group('a',orange(),(-.35,.35,.66),(.35,-.25,0),1),group('b',cut((.92,.27,.008),(.96,.36,.015),((.95,.34,.02),(.98,.5,.05))),(.55,-.35,.58),(1.12,.12,.35),.92)],
 'avocado':lambda:[group('a',avocado(True),(-.36,-.25,.42),(.85,.1,.95),1),group('b',avocado(False),(.62,.35,.62),(1.05,-.12,2.2),.98)],
 'blueberry':lambda:[group(f'b{i}',berry(),(x,y,z),(a,b,i),s) for i,(x,y,z,a,b,s) in enumerate([(-.62,0,.34,.9,-.3,1),(.05,-.35,.34,1.15,.1,1.02),(.68,.02,.34,.7,.5,.98),(-.28,.42,.36,.3,0,1),(.4,.5,.36,.5,.2,1),(-.28,.02,.86,1.0,-.2,.98),(.34,.06,.86,.85,.35,1),(.02,.1,1.28,.8,0,.9)])],
 'banana':lambda:[group('a',banana(),(0,-.28,.12),(.35,0,.15),1),group('b',banana(),(.05,.08,.24),(.12,0,.05),1.0),group('c',banana(),(.1,.42,.36),(-.12,0,-.08),.98)],
 'watermelon':lambda:[group('a',watermelon(),(-.12,.1,1.02),(-.12,.0,.38),1.02),group('b',watermelon(),(.42,.75,1.0),(-.1,.12,-.35),.96)],
}
def plank(w,d,h,at,m,r=.02):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); o=obj('pl',bm,m,False); o.scale=(w,d,h); o.location=at; v=o.modifiers.new('b','BEVEL'); v.width=r; v.segments=3; return o
def box():
    def f(t,b):
        c=t.nodes.new('ShaderNodeTexCoord'); m=t.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value=(1.2,9,9); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.2; n.inputs['Detail'].default_value=8; t.links.new(c.outputs['Object'],m.inputs[0]); t.links.new(m.outputs[0],n.inputs['Vector']); t.links.new(ramp(t,n.outputs[0],[(.3,(.4,.2,.07)),(.7,(.72,.45,.2))]),b.inputs['Base Color']); bump(t,b,n.outputs[0],.2,.01)
    w=mat('wood',(.6,.36,.14),.6,0,0,f)
    for z in (.2,.62): plank(4.3,.1,.34,(0,-1.0,z),w); plank(4.3,.1,.34,(0,1.0,z),w)
    for x in (-2.12,2.12):
        plank(.14,2.1,.9,(x,0,.44),w)
    plank(4.2,2,.1,(0,0,.05),w)
    P=[('orange',orange,(-1.55,-.35,1.0),(.3,.2,0),.88),('orange',orange,(-.75,.45,1.12),(.5,-.2,1),.9),('cut',lambda:cut((.92,.27,.008),(.96,.36,.015),((.95,.34,.02),(.98,.5,.05))),(-.72,-.5,1.08),(1.0,.05,.1),.78),('w',watermelon,(-1.6,.6,1.72),(-.1,.1,.2),.95),('av',lambda:avocado(True),(.2,-.45,1.12),(.95,.1,1.2),.78),('ban',banana,(.72,.55,1.35),(.2,-.25,.15),.98),('ban',banana,(.82,.3,1.2),(.4,-.2,.12),.98),('s1',strawberry,(1.0,-.55,1.08),(1.9,.2,.2),.58),('s2',strawberry,(1.55,-.5,1.05),(1.8,-.3,-.7),.6),('s3',strawberry,(1.3,-.1,1.35),(2.0,.1,.7),.6),('s4',strawberry,(1.85,-.05,1.12),(1.9,.1,1.4),.56)]
    for n,f,a,t,s in P: group(n,f(),a,t,s)
    for i,(x,y,z) in enumerate([(.62,-.72,.98),(.5,-.3,1.35),(.72,-.45,1.42)]): group(f'q{i}',berry(),(x,y,z),(.9,.2*i,i),.62)
hero=what=='box'
if hero: box()
else: scenes[what]()
g=bpy.data.meshes.new('g'); bm=bmesh.new(); bmesh.ops.create_grid(bm,size=9); bm.to_mesh(g); go=bpy.data.objects.new('ground',g); sc.collection.objects.link(go); go.is_shadow_catcher=True
def light(at,size,power,color=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=color; o=bpy.data.objects.new('l',l); o.location=at; o.rotation_euler=(Vector((0,0,.5))-Vector(at)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
light((-3.2,-2.6,5.2),3.2,300,(1,.96,.9)); light((4,-2,2.6),3,130,(.92,.96,1)); light((1.5,4,3.5),2,220)
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.5; sc.world=w
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.lens=66 if hero else (84 if what in ('strawberry','avocado','orange') else 94); aim=Vector((0,0,1.0 if hero else .62)); at=Vector((0,-9.4,4.2)) if hero else Vector((0,-5.6,2.9)); co.location=aim+at*(.94 if hero else 1.0); co.rotation_euler=(-at).to_track_quat('-Z','Y').to_euler()
sc.render.resolution_x=px; sc.render.resolution_y=int(px*.66) if hero else px; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=out+what+'.png'; bpy.ops.render.render(write_still=True)
