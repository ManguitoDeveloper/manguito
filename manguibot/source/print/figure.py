from core import *
from shapely import affinity as af
from shapely.geometry import Point,box as rect
import pickle,time
from hats import *
name=sys.argv[1];t0=time.time();os.makedirs(f'{WORK}/art',exist_ok=True)
CONF=dict(rock=dict(src='bot-rock',k=105,eyes='star',base='burst',roll=-6,pitch=2),builds=dict(src='builds',k=86,eyes='focus',base='brick',roll=-5,pitch=4),designs=dict(src='designs',k=86,eyes='calm',base='splat',roll=7,pitch=-3),explores=dict(src='explores',k=86,eyes='open',base='compass',roll=-4,pitch=7),bookend=dict(src='bot-presentright',k=140,eyes='cool',base=None))[name]
bot=CONF['src'].startswith('bot');d=load(CONF['src']);nd=load('bot-neutral') if bot else d
hood,scr=[next(v for k,v in nd.items() if n in k) for n in(('Hoodie','Screen') if bot else ('7:','8:'))] if name=='builds' or bot else sorted([v for k,v in d.items() if len(v['p'])>6000 and (v['c'] in('#f0ff94','#e2ff9e','#010102')) and np.ptp(v['p'][:,2])>.6],key=lambda v:-len(v['p']))
b=Body(hood,scr,1)
ORANGE=[(0,'#e04e05'),(.18,'#ee6707'),(.4,'#fb8a0a'),(.65,'#ffab10'),(1,'#ffd21f')];GREEN=[(0,'#1f6a10'),(.2,'#2f8a17'),(.5,'#5fb52c'),(.8,'#8edb5c'),(1,'#b5ec6e')];LEAF=[(0,'#3f9a1b'),(1,'#8fdc3c')]
P=[]
def add(n,m,col,ramp=None,frame=None,rough=.38,group=''):
    p,i=arr(m) if isinstance(m,m3.Manifold) else (np.asarray(m.vertices),np.asarray(m.faces));P.append(dict(name=n,p=np.array(p,float),i=np.array(i,int),col=col,ramp=ramp,frame=frame,rough=rough,group=group))
def lip():
    """The edge of the hood as you see it from the front, traced with straight rays, then made smooth."""
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    g_=.0025;xs=np.arange(b.out[:,0].min()-.06,b.out[:,0].max()+.06,g_);zs=np.arange(b.out[:,1].min()-.06,b.out[:,1].max()+.06,g_);X,Z=np.meshgrid(xs,zs);o_=np.c_[X.ravel(),np.full(X.size,-2.),Z.ravel()];hit=[]
    for v in(hood,scr):
        y=np.full(len(o_),9.);l_,r_,_=RayMeshIntersector(trimesh.Trimesh(v['p']*100,v['i'],process=False)).intersects_location(o_*100,np.tile([0,1.,0],(len(o_),1)),multiple_hits=False);y[r_]=l_[:,1]/100;hit.append(y.reshape(X.shape))
    global SEEN;SEEN=np.c_[X.ravel(),hit[1].ravel(),Z.ravel()];SEEN=SEEN[SEEN[:,1]<8]
    c_=max(measure.find_contours((hit[1]<hit[0]).astype(float),.5),key=len);p_=Polygon(np.c_[xs[0]+c_[:,1]*g_,zs[0]+c_[:,0]*g_]).buffer(0);p_=max(getattr(p_,'geoms',[p_]),key=lambda q:q.area)
    s_=Polygon(fourier(np.array(p_.exterior.coords),9,720));out_=max([s_.exterior.distance(Point(q)) for q in p_.exterior.coords if not s_.contains(Point(q))] or [0]);print(name,'lip: smooth line is off by at most mm',round(out_*CONF['k'],2));return s_.buffer(out_+.004,quad_segs=32)
hole=lip()
def whole(m):
    """The same solid without the empty rooms inside it."""
    p,i=arr(m);g=trimesh.Trimesh(p,i,process=False);c=max(g.split(only_watertight=False),key=lambda x:x.volume);return man(c.vertices,c.faces)
rs=radial(scr['p'],scr['i'],b.c);assert not np.isnan(rs).any();L_s=lap();rs=[rs:=rs+.5*(L_s@rs) for _ in range(30)][-1];core=b.c+b.V*rs[:,None]
fc=SEEN[shapely.contains_xy(hole.buffer(-.008),SEEN[:,0],SEEN[:,2])];hx,hz=hole.centroid.x,hole.centroid.y;PW=[(i_,j_) for i_ in range(7) for j_ in range(7-i_)]
bas=lambda x,z:np.stack([((x-hx)*3)**i_*((z-hz)*3)**j_ for i_,j_ in PW],-1);cf=np.linalg.lstsq(bas(fc[:,0],fc[:,2]),fc[:,1],rcond=None)[0]
def field(x,z): return bas(x,z)@cf
def lean(x,z):
    """How much longer a straight line through the glass is where the glass is steep."""
    q=1e-4;return np.minimum(np.sqrt(1+((field(x+q,z)-field(x-q,z))/(2*q))**2+((field(x,z+q)-field(x,z-q))/(2*q))**2),2.)
err=field(fc[:,0],fc[:,2])-fc[:,1];print(name,'glass follows the art within mm',np.round(np.percentile(abs(err),[50,95,100])*CONF['k'],2))
def shell(poly,x,r,y1,n=720):
    """The glass, x bigger, inside an outline: a rounded border of radius r, straight sides, and flat at y1."""
    ring=poly.exterior;o_=np.array([ring.interpolate(q,normalized=True).coords[0] for q in np.arange(n)/n]);cc=np.array([hx,hz]);d_=o_-cc;ln=np.linalg.norm(d_,axis=1)[:,None];far=cKDTree(np.array([ring.interpolate(q,normalized=True).coords[0] for q in np.arange(n*6)/(n*6)]))
    dep=np.r_[r*(1-np.cos(np.linspace(0,np.pi/2,14))),r+(ln.min()*.985-r)*np.linspace(0,1,46)[1:]] if r else ln.min()*.985*np.linspace(0,1,48);rows=[]
    for q in dep:
        p=cc+d_*(1-q/ln.min()*np.clip((q/ln.min())/.5,0,1)-(q/ln)*(1-np.clip((q/ln.min())/.5,0,1)));e=far.query(p)[0] if r and q<r*1.6 else np.full(n,9.);y=field(p[:,0],p[:,1])-x*lean(p[:,0],p[:,1])
        if r: m_=np.clip(r-e,0,r);y=y+r-np.sqrt(np.maximum(r*r-m_*m_,0))
        rows.append(np.c_[p[:,0],y,p[:,1]])
    m_=len(rows);v=np.concatenate(rows+[np.c_[o_[:,0],np.full(n,y1),o_[:,1]],[[hx,float(field(np.array([hx]),np.array([hz]))[0])-x,hz]],[[hx,y1,hz]]]);a=np.arange(n);b2=(a+1)%n;f=[]
    for k_ in range(m_-1): f+=[np.c_[k_*n+a,(k_+1)*n+a,(k_+1)*n+b2],np.c_[k_*n+a,(k_+1)*n+b2,k_*n+b2]]
    k_=m_;f+=[np.c_[a,b2,k_*n+b2],np.c_[a,k_*n+b2,k_*n+a],np.c_[(m_-1)*n+a,np.full(n,(m_+1)*n),(m_-1)*n+b2],np.c_[k_*n+a,k_*n+b2,np.full(n,(m_+1)*n+1)]];f=np.concatenate(f);g=trimesh.Trimesh(v,f,process=False)
    return man(v,f if g.volume>0 else f[:,::-1])
glass=lambda x:shell(hole.buffer(.03),x,0,1.)
yy_=field(*np.array(hole.exterior.coords).T);back=yy_.max()+.05
dome=lambda x:man(b.c+b.V*(rs+x)[:,None],ICO.faces);art=lambda v:man(*[(lambda g:(g.vertices,g.faces))(trimesh.Trimesh(v['p'],v['i'],process=True))][0])
hoodm=art(hood);inside=man(b.skin(np.full(len(b.V),-.03)),ICO.faces).trim_by_plane([0,1,0],float(back+.02))
cz_=b.out[:,1].min()*.5+b.out[:,1].max()*.5+.01
def rolled(m,h,rad):
    """The same body with the screen's opening and the finger notch cut in, every cut edge rolled over with a real radius."""
    from scipy import ndimage as nd
    p,i=arr(m);g=trimesh.Trimesh(p,i,process=True);q,fi=trimesh.sample.sample_surface(g,int(g.area/(h*.45)**2),seed=2)
    ba=trimesh.triangles.points_to_barycentric(g.triangles[fi],q);nr=(g.vertex_normals[g.faces[fi]]*ba[:,:,None]).sum(1);nr/=np.linalg.norm(nr,axis=1)[:,None];vn=g.vertex_normals[g.faces[fi]];fl=((vn*g.face_normals[fi][:,None]).sum(2)<.94).any(1);tr=g.triangles[fi];off=((((tr-q[:,None])*vn).sum(2))[:,:,None]*vn*ba[:,:,None]).sum(1);off[fl]=0;q=q+.75*off;nr[fl]=g.face_normals[fi][fl]
    lo=p.min(0)-5*h;n=np.ceil((p.max(0)+5*h-lo)/h).astype(int);near=np.zeros(n,bool);near[tuple(np.round((q-lo)/h).astype(int).T)]=True;wall=nd.binary_dilation(near,iterations=2);band=nd.binary_dilation(near,iterations=4)
    lab,_=nd.label(~wall);D=np.where(lab==lab[0,0,0],1.,-1.)*6*h;ix=np.argwhere(band);x=lo+ix*h;_,j=cKDTree(q).query(x,k=3,workers=2);v=np.einsum('ijk,ijk->ij',x[:,None]-q[j],nr[j]).mean(1);D[tuple(ix.T)]=np.clip(v,-6*h,6*h)
    D=nd.gaussian_filter(D,1.1);X,Y,Z=[lo[k]+np.arange(n[k])*h for k in range(3)];gx,gz=np.meshgrid(X,Z,indexing='ij');pts=shapely.points(gx,gz);e2=shapely.distance(hole.exterior,pts)*np.where(shapely.contains(hole,pts),-1,1)
    smax=lambda u,w,k:np.maximum(u,w)+np.maximum(k-abs(u-w),0)**2/(4*k)
    mm=1/CONF['k'];wt=np.clip((4.5*mm-abs(e2))/(2.5*mm),0,1);wt=(wt*wt*(3-2*wt))[:,None,:]*np.clip((back-Y-1.5*mm)/(2*mm),0,1)[None,:,None];D=D*(1-wt)+nd.gaussian_filter(D,1.35*mm/h)*wt
    cutter=np.maximum(e2[:,None,:],(Y-back)[None,:,None]);D=smax(D,-cutter,rad*3.4)
    sc=np.array([8.5,5,3.2])/CONF['k'];cn=np.array([b.mid,-.405 if name in('rock','bookend') else -.39,b.out[:,1].min()]);qx=[(U-cn[k])/sc[k] for k,U in enumerate((X,Y,Z))];e=np.sqrt(qx[0][:,None,None]**2+qx[1][None,:,None]**2+qx[2][None,None,:]**2);D=smax(D,-(e-1)*sc[2],rad*3.4)
    vv,ff,_,_=measure.marching_cubes(D.astype(np.float32),0,spacing=(h,)*3);w=trimesh.Trimesh(vv+lo,ff[:,::-1],process=True);w=max(w.split(only_watertight=True),key=lambda c:abs(c.volume));w.invert() if w.volume<0 else None
    return man(w.vertices,w.faces).simplify(.004/CONF['k'])
pre=whole(whole(hoodm+dome(-.0008)+inside)-(prism(hole.buffer(.012),-1,back)-hoodm)+(prism(hole.buffer(.016),-1,back+.01)^glass(-.012)));body=rolled(pre,(.5 if name=='bookend' else .38)/CONF['k'],.7/CONF['k'])
body=whole(body-(prism(hole.buffer(.0008),-1,back)^glass(-.022)));print(name,'body closed',body.num_tri(),len(body.decompose()))
print(name,'body',body.num_tri(),'pieces',len(body.decompose()));print(name,'screen edge from y',yy_.min().round(3),'to',yy_.max().round(3))
cx,cz=b.mid,(b.out[:,1].min()+b.out[:,1].max())/2+.01;w=np.ptp(b.out[:,0]);dx=w*.225;u=w/.6
MM=1/CONF['k'];DOT,PITCH=(.66*MM,2.3*MM) if name=='rock' else (.95*MM,2.9*MM) if name=='bookend' else (.59*MM,2.15*MM);wall=1.8*MM;LEDR=(2.5 if bot else 1.5)*MM
inner=hole.buffer(-.0025-wall)
hh=np.ptp(b.out[:,1]);MAG=[(cx+s*w*.28,cz-hh*.27) for s in(-1,1)]
flip=lambda r:[x[::-1] for x in r]
STAR=["....#....","...###...","...###...","#########",".#######.","..#####..",".#######.",".###.###.","##.....##"]
OPEN=[".####.","######","######","######","######","######",".####."];ARC=["..####..",".######.","###..###","##....##"];HEART=[".##.##.","#######","#######",".#####.","..###..","...#..."]
FOCUS=["###....","######.","#######","#######","#######",".#####."];CALM=["..###..",".#####.","#######","#######"];PUSH=["##.....","####...","..####.","....###","..####.","####...","##....."]
if bot: OPEN=[".#####."]+["#######"]*7+[".#####."];ARC=["...###...",".#######.","#########","###...###","##.....##"];HEART=[".###.###.","#########","#########","#########",".#######.","..#####..","...###...","....#...."]
COOL=['.........','#########','#########','#########','.#######.','..#####..'] ;BROW=['#########','.........','#########','#########','.#######.','..#####..']
MAPS=dict(cool=[COOL,BROW],star=[STAR]*2,open=[OPEN]*2,smile=[ARC]*2,heart=[HEART]*2,focus=[FOCUS,flip(FOCUS)],calm=[CALM]*2,push=[PUSH,flip(PUSH)],wink=[OPEN,ARC])
def lugs_at():
    """Where the two screws go: far from the edge, and clear of the dots of every face this figure has."""
    allk={CONF['eyes'],'smile','heart'};D=[(cx+s*dx+(b_-(max(map(len,r_))-1)/2)*PITCH,cz-(a-(len(r_)-1)/2)*PITCH) for k in allk for s,r_ in zip((-1,1),MAPS[k]) for a,row in enumerate(r_) for b_,ch in enumerate(row) if ch=='#'];D=np.array(D);out=[]
    for s in(-1,1):
        best=None
        for rr in np.arange(14.6,17,.2):
            for g in np.radians(np.arange(25,80,1.5)):
                q=np.array([cx+s*rr*MM*np.cos(g),cz+rr*MM*np.sin(g)]);e=float(inner.exterior.distance(Point(q)))/MM if inner.contains(Point(q)) else 0;dd=np.hypot(*(D-q).T).min()/MM
                sc=min(e-2.1,dd-3.6)
                if best is None or sc>best[0]: best=(sc,tuple(q),e,dd)
        out.append(best[1]);print(name,'screw',s,'edge mm',round(best[2],2),'dot mm',round(best[3],2))
    return out
LUG=None if bot else lugs_at()
def module(kind):
    """The screen as a light box: a black front with round holes, a clear insert that fills them, and a back with a window for each light."""
    dots=[]
    for s,rows in zip((-1,1),MAPS[kind]):
        n_=max(map(len,rows))
        for a,row in enumerate(rows):
            for b_,ch in enumerate(row):
                if ch=='#': dots.append(Point(cx+s*dx+(b_-(n_-1)/2)*PITCH,cz-(a-(len(rows)-1)/2)*PITCH))
    disc=lambda r:m3.Manifold.batch_boolean([m3.Manifold.cylinder(1,r,r,20).rotate([90,0,0]).translate([p.x,b.c[1]-.12,p.y]) for p in dots],m3.OpType.Add)
    yb=back-.003;front=shell(hole.buffer(-.0022),0,1.5*MM,yb);room=shell(inner,-wall,0,yb+.01);lug=[(cx,cz+s*15.2*MM) for s in(-1,1)] if min(inner.bounds[3]-cz,cz-inner.bounds[1])>17*MM else LUG
    lugs=m3.Manifold();screw=m3.Manifold()
    for x,z in lug: lugs=lugs+m3.Manifold.cylinder(1,2.7*MM,2.7*MM,40).rotate([90,0,0]).translate([x,yb-2.2*MM,z]);screw=screw+m3.Manifold.cylinder(7*MM,.8*MM,.8*MM,24).rotate([90,0,0]).translate([x,yb-2.2*MM,z])
    front=front-(room-lugs)-(screw^glass(-1.2*MM))-disc(DOT+.08*MM)
    pad=shapely.unary_union([p.buffer(DOT+1.1*MM) for p in dots]).buffer(1.4*MM).buffer(-1.4*MM);xs=[p.x for p in dots];pad=pad.union(rect(cx-dx,cz-1.6*MM,cx+dx,cz+1.6*MM)).intersection(inner.buffer(-.3*MM))
    clear=((prism_all(pad,-1,b.c[1])^glass(-wall-.08*MM))-glass(-wall-1.1*MM))+(disc(DOT-.07*MM)^(glass(.35*MM)-glass(-wall-.5*MM)))
    plate=prism(inner.buffer(-.12*MM),yb-2.2*MM,yb)
    for x,z in lug: plate=plate-m3.Manifold.cylinder(1,1.15*MM,1.15*MM,24).rotate([90,0,0]).translate([x,.4,z])-m3.Manifold.cylinder(1.2*MM,2.1*MM,2.1*MM,32).rotate([90,0,0]).translate([x,yb+.001,z])
    for x,z in MAG: plate=plate+m3.Manifold.cylinder(4*MM,4.2*MM,4.2*MM,48).rotate([90,0,0]).translate([x,yb-.5*MM,z])
    for x,z in MAG: plate=plate-m3.Manifold.cylinder(3.2*MM,3.1*MM,3.1*MM,48).rotate([90,0,0]).translate([x,yb+.001,z])
    for s in(-1,1): plate=plate-m3.Manifold.cylinder(8*MM,LEDR+.9*MM,LEDR+.9*MM,48).rotate([90,0,0]).translate([cx+s*dx,yb+4*MM,cz])
    posts=m3.Manifold()
    for x,z in lug: posts=posts+m3.Manifold.cylinder(1,2.9*MM,2.9*MM,40).rotate([90,0,0]).translate([x,yb-2.05*MM,z])
    clear=clear-posts;clear=max(clear.decompose(),key=lambda m:m.volume());plate=(plate-posts)^glass(-wall-.15*MM);clear=clear-m3.Manifold.batch_boolean([m3.Manifold.cylinder(4.3*MM,4.4*MM,4.4*MM,40).rotate([90,0,0]).translate([x,yb-.4*MM,z]) for x,z in MAG],m3.OpType.Add)
    print(name,'dots',len(dots),'light room depth mm',round((yb-2.2*MM-(b.q[(abs(b.q[:,0]-cx)<.03)&(abs(b.q[:,2]-cz)<.03)&(b.q[:,1]<0)][:,1].mean()+wall))/MM,1))
    big=lambda m:np.array(m.bounding_box())
    bb,bf=big(plate),big(front);print(name,kind,'BACK covers',round(float((bb[3]-bb[0])/(bf[3]-bf[0])),2),round(float((bb[5]-bb[2])/(bf[5]-bf[2])),2),'pieces',[len(m.decompose()) for m in(front,clear,plate)])
    skin_=glass(-.1*MM)-glass(-.6*MM);full=[(clear^skin_^m3.Manifold.cylinder(1,.4*MM,.4*MM,12).rotate([90,0,0]).translate([p.x,b.c[1]-.12,p.y])).volume()>1e-12 for p in dots]
    print(name,kind,'EMPTY dots',len(dots)-sum(full),'of',len(dots),'| screw centre to edge',[round(float(inner.exterior.distance(Point(q)))/MM,1) for q in lug],'to nearest dot',round(float(min(p.distance(Point(q)) for p in dots for q in lug))/MM,1),'to magnet',round(min(float(np.hypot(q[0]-m[0],q[1]-m[1])) for q in lug for m in MAG)/MM,1),'to battery centre',round(float(np.hypot(lug[0][0]-cx,lug[0][1]-cz))/MM,1))
    return front,clear,plate
def prism_all(poly,y0,y1):
    return m3.Manifold.batch_boolean([prism(g,y0,y1) for g in getattr(poly,'geoms',[poly])],m3.OpType.Add)
R,T=rigid(nd[next(k for k in nd if 'Hoodie' in k)]['p'],d[next(k for k in d if 'Hoodie' in k)]['p']) if bot else (np.eye(3),np.zeros(3))
ram=ORANGE if bot else GREEN;pose=(R,T);lo=(b.q[:,2].min(),b.q[:,2].max())
add('body',body,ram[2][1],ram,('local',)+lo,group='body')
g,ins,bk=module(CONF['eyes']);add('screen',g,'#08090e',rough=.06,group='screen');add('dots',ins,'#eaf3ff',rough=.3,group='screen');add('screen-back',bk,'#24262f',rough=.5,group='screen')
for q in P: q['p']=np.array(q['p']@R.T+T)
EX={}
for kd_ in({'rock':('smile','heart','wink'),'bookend':('smile','wink')}.get(name,('smile','heart'))):
    f_,c_,_=module(kd_);EX[kd_]=[tuple(np.array(x) for x in arr(m)) for m in(f_,c_)]
top=(b.q[b.q[:,2].argmax()])@R.T+T;up=R@np.array([0,0,1.])
tm=lambda v:trimesh.Trimesh(v['p'],v['i'],process=True)
def fat(m,x): m=m.copy();m.vertices=m.vertices+m.vertex_normals*x;return m
def shoulder(m): return man(m.vertices,m.faces)
def blade(old,stem,up_,slim=.47,fold=25):
    """A slim leaf with a pointed tip, a folded middle and a soft arch, where the old one was."""
    from base import loft
    c_=old.vertices.mean(0);ax=np.linalg.svd(old.vertices-c_,full_matrices=False)[2];l_=ax[0];s_=stem.vertices.mean(0);l_=l_ if (c_-s_)@l_>0 else -l_
    e=(old.vertices-c_)@l_;L=np.ptp(e)*1.08;foot=c_+l_*e.min();n_=ax[2]*np.sign(ax[2]@(up_*.7+[0,-.7,0]) or 1)*.45+up_*.75+np.array([0,-.55,0]);n_=n_-l_*(n_@l_);n_/=np.linalg.norm(n_);sd=np.cross(n_,l_)
    f_=lambda q:q**.72*(1-q)**1.02;top_=f_(np.linspace(0,1,400)).max();rings=[];tf=np.tan(np.radians(fold));mid,edge,stalk=(2.8,1.15,1.7) if bot else (2.3,1.05,1.35)
    for q in np.r_[0,np.linspace(.012,.985,72),1]:
        w_=max(L*slim/2*f_(q)/top_,stalk*MM*max(0,1-(q/.22)**2),.5*edge*MM*(1 if q<1 else .5));body_=min(1,w_/(L*slim*.22));th=(edge+(mid-edge)*body_)*MM/2;th=max(th,stalk*MM*.85*max(0,1-(q/.22)**2));flat=min(1,max(0,(q-.04)/.16));row=[]
        spine=foot+l_*(L*q)+n_*L*(.15*np.sin(np.pi*q*.92)-.07*q**3)
        us=np.linspace(-1,1,25);er=min(edge*MM/2,w_*.9)
        lift=lambda v:tf*flat*abs(v)*w_*(1-.28*abs(v));half=lambda v:max(0,1-abs(v)**2.6)*(th-er)+er*np.sqrt(max(0,1-max(0,(abs(v)*w_-(w_-er))/er)**2))
        for v in us: row.append(spine+sd*v*w_+n_*(lift(v)+half(v)))
        for v in us[::-1][1:-1]: row.append(spine+sd*v*w_+n_*(lift(v)-half(v)-(.5*MM*body_*np.exp(-(v*w_/(.9*MM))**2))))
        rings.append(np.array(row))
    a=arr(loft(rings));m=trimesh.Trimesh(a[0],a[1],process=True)
    if m.volume<0: m.invert()
    m.metadata['foot']=rings[0].mean(0);print(name,'leaf mm',round(L/MM,1),'x',round(L*slim/MM,1),'closed',m.is_watertight);return m
def join(leaf,stem,deep=.012):
    """Brings a leaf to its stem until it goes a little into it."""
    if not bot:
        f_=leaf.metadata['foot'];q_,_=trimesh.sample.sample_surface(stem,60000,seed=1);q_=q_[q_[:,2]>q_[:,2].min()+3.4*MM];t_=q_[np.linalg.norm(q_-f_,axis=1).argmin()];v=t_-f_;g=np.linalg.norm(v);leaf.apply_translation(v+v/max(g,1e-9)*deep);return leaf
    d_,j=cKDTree(stem.vertices).query(leaf.vertices);k=d_.argmin();v=stem.vertices[j[k]]-leaf.vertices[k];n=np.linalg.norm(v);leaf.apply_translation(v+(v/n*deep if n else 0));return leaf
if bot:
    if name=='bookend':
        o_=load('bot-wavethumb');R2,T2=rigid(o_[next(k for k in o_ if 'Hoodie' in k)]['p'],d[next(k for k in d if 'Hoodie' in k)]['p']);ka=next(k for k in o_ if 'Arm_L' in k);d[next(k for k in d if 'Arm_L' in k)]=dict(o_[ka],p=o_[ka]['p']@R2.T+T2)
    for k,v in d.items():
        if 'Arm' in k: add('arm-'+k[-1].lower(),shoulder(fat(tm(v),.003)),ram[2][1],[(0,'#ee6707'),(1,'#fb8a0a')],('arm',),group='arm-'+k[-1].lower())
    stem=fat(tm(next(v for k,v in d.items() if 'Stem' in k)),.009);leaf=tm(next(v for k,v in d.items() if 'Leaf' in k))
    low=stem.vertices[(stem.vertices@up).argmin()];mv=top-up*.03-low;stem.apply_translation(mv);leaf.apply_translation(mv);leaf=join(blade(leaf,stem,up),stem,.02)
    add('stem',stem,'#3f8a17',LEAF,('own',),group='top');add('leaf',leaf,'#7CCB30',LEAF,('own',),group='top')
else:
    n=0
    for k,v in d.items():
        m=tm(v);c=v["c"];z=m.vertices[:,2]
        if v is hood or v is scr: continue
        if 'Skinned' in k: s='l' if m.vertices[:,0].mean()>0 else 'r';add('arm-'+s,shoulder(fat(m,.004)),'#5fb52c',[(0,'#2f8a17'),(1,'#79c93f')],('arm',),group='arm-'+s);continue
        if c==hood['c']:
            q=sorted(m.split(only_watertight=False),key=lambda a:a.vertices[:,2].min());stem=fat(q[0],.006);gz=stem.vertices[:,2].min();[add('stem',stem,'#3f8a17',LEAF,('own',),group='top')]
            for a in q[1:]: add('leaf',join(blade(a,stem,np.array([0,0,1.])),stem,.005),'#7CCB30',LEAF,('own',),group='top')
            continue
        kind='tool' if k.split(':')[1] not in('Mesh',) or int(k.split(':')[0])>=len(d)-2 else 'hat' if z.min()>.5 else 'belt' if z.max()<.45 else 'mix'
        if kind!='mix': parts=[m]
        else:
            hi=m.triangles_center[:,2]>.5;parts=[m.submesh([np.nonzero(h)[0]],append=True) for h in(hi,~hi) if h.any()]
        for a in parts:
            if (kind=='hat' or a.vertices[:,2].mean()>.5) and kind!='tool':
                if name=='designs' and c=='#22232e': continue
                if name=='explores' and len(a.faces)>9000:
                    a=trimesh.util.concatenate([q for q in a.split(only_watertight=False) if np.ptp(q.vertices,axis=0).max()>.3])
            g_=kind if kind!='mix' else 'hat' if a.vertices[:,2].mean()>.5 else 'belt'
            if g_=='hat' and len(a.faces)>2000 and len(a.faces)<9000 and a.is_watertight:
                try: a=a.subdivide_loop(2)
                except Exception: pass
            col=c
            if g_=='tool':
                big=np.ptp(a.vertices[:,2]);first=int(k.split(':')[0])==len(d)-2
                col={'builds':('#8f96a3','#f07a14'),'designs':('#f0680a','#f2c46b'),'explores':('#343743','#ffe58a')}[name][0 if first else 1]
                if name=='designs' and first:
                    for q in a.split(only_watertight=False): r_=np.ptp(q.vertices,axis=0).max();add(f'tool{n}',fat(q,.007 if len(q.vertices)<400 and r_<.5 else .001),'#f0680a' if q.volume>.002 else '#aab0bb',group='tool');n+=1
                    continue
                a=fat(a,.002)
            add(f'{g_}{n}',a,col,group=g_);n+=1
if not bot:
    grow={'designs':(1.055,.03),'builds':(1.02,.008),'explores':(1.02,.008)}[name];hats=[q for q in P if q['group']=='hat'];P=[q for q in P if q['group']!='hat'];hc=np.concatenate([q['p'] for q in hats]);hm=(hc.min(0)+hc.max(0))/2
    ms=[(welded((q['p']-hm)*grow[0]+hm+[0,0,grow[1]],q['i']),q['col']) for q in hats];big=max(range(len(ms)),key=lambda k:np.prod(np.ptp(ms[k][0].vertices,axis=0)));main=[];small=[]
    for k,(m,c) in enumerate(ms):
        wide=np.ptp(m.vertices,axis=0).max()>.25
        if k==big: m=topped(m,MM);main.append((m,c))
        elif wide and m.is_watertight and m.body_count==1: r_=roundring(m,8,*((2.2*MM,.8*MM) if c=='#0f6b46' else (.8*MM,.35*MM) if name=='explores' else (0,0)));print(name,'ring',c,len(m.faces),'->',len(r_.faces) if r_ else 'kept');main.append((r_ or m,c))
        elif wide and c=='#ffd21f': main.append((capped(m),c))
        else: small.append((m,c))
    for m,c in main: add(f'hat{n}',m,c,group='hat');n+=1
    skin=Skin([m for m,_ in main])
    for m,c in small:
        gs=[g for g in groups(m,.35*MM)];done=[]
        for g in gs:
            if np.ptp(g,axis=0).max()>.3: continue
            done.append(stitch(g,skin,MM) if len(gs)>40 else seated(g,skin,MM,turn=c!='#22232e'))
        print(name,'small things',c,len(gs),'kept',len(done))
        if len(gs)>40: add(f'hat{n}',trimesh.util.concatenate([x for x,_ in done]),c,group='hat');P[-1]['bits']=[(np.array(x.vertices),np.array(x.faces),np.array(v)) for x,v in done];n+=1
        else:
            for x,v in done: add(f'hat{n}',x,c,group='hat');P[-1]['bits']=[(np.array(x.vertices),np.array(x.faces),np.array(v))];n+=1
            if done: skin=Skin([m_ for m_,_ in main]+[x for x,_ in done])
    st=next(q for q in P if q['name']=='stem')['p'];ft=st[st[:,2]<st[:,2].min()+.03];z_=skin.at(ft,np.array([0,0,1.]),.6);under=float(np.nanmax(z_))+.5*MM
    for q in P:
        if q['group']=='top': q['p']=q['p']-[0,0,under]
if CONF['base'] is None:
    z0=P[0]['p'][:,2].min()+.055
    m=man(P[0]['p'],P[0]['i']).trim_by_plane([0,0,1],z0);P[0]['p'],P[0]['i']=[np.array(x) for x in arr(m)];h=next(q for q in P if q['name']=='arm-r');x0=h['p'][:,0].min()+.022;m=man(h['p'],h['i']).trim_by_plane([1,0,0],x0);h['p'],h['i']=[np.array(x) for x in arr(m)]
else:
    a,c_=np.radians(CONF.get('pitch',0)),np.radians(CONF.get('roll',0));Rx=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]);Ry=np.array([[np.cos(c_),0,np.sin(c_)],[0,1,0],[-np.sin(c_),0,np.cos(c_)]]);Q=Ry@Rx;o=T+R@b.c
    for q in P:
        q['p']=(q['p']-o)@Q.T+o
        if 'bits' in q: q['bits']=[(np.array((a_-o)@Q.T+o),f_,np.array(v_@Q.T)) for a_,f_,v_ in q['bits']]
    up=Q@up;z0=P[0]['p'][:,2].min();gap=.17;c0=np.array([o[0],o[1]+.05]);r=.40
    from base import plinth,loft
    H=.25;zb=z0-gap;B_,pl,le,ld=plinth({'rock':'Manguibot','builds':'Builds','designs':'Designs','explores':'Explores'}[name]);rod=(3 if name=='rock' else 2.5)/CONF['k']
    bo=man(P[0]['p'],P[0]['i']);yy=c0[1]+.17;rb=trimesh.Trimesh(P[0]['p'],P[0]['i'],process=False);hit=rb.ray.intersects_location([[c0[0],yy-.02,zb-.2]],[[0,0,1]])[0];en=hit[hit[:,2].argmin()];dr=np.array([0,-.34,.94]);dr/=np.linalg.norm(dr)
    p0=np.array([c0[0],c0[1]+.215,zb]);p1=p0+[0,0,.10];p2=en-dr*.10;ts=np.linspace(0,1,40)[:,None];cv=(1-ts)**3*p0+3*(1-ts)**2*ts*p1+3*(1-ts)*ts*ts*p2+ts**3*en
    cv=cv+(1-ts)**3*[0,0,.013];tv=np.gradient(cv,axis=0);tv/=np.linalg.norm(tv,axis=1)[:,None];tv[0]=[0,0,1.];st_=np.linspace(0,1,40);qa=np.linspace(0,np.pi/2,10)
    path=np.r_[[p0-[0,0,.10],p0-[0,0,.012],p0-[0,0,.0118]],[p0+[0,0,.005+.008*np.sin(q)] for q in qa],cv[1:],[en+dr*.05,en+dr*.115]];rn=.034 if name=='rock' else .0375;rad=np.r_[[rn,rn,.068],.060+.008*np.cos(qa),(rn+(.060-rn)*np.exp(-st_*8.5))[1:],[rn,rn]];bore=[];line=[];tgs=np.r_[np.tile([0,0,1.],(13,1)),tv[1:],[dr,dr]];ring=[]
    for c_p,r_,tg in zip(path,rad,tgs):
        sd=np.array([1.,0,0]);nb=np.cross(tg,sd);a_=np.linspace(0,2*np.pi,96,endpoint=False);ring.append(c_p+r_*1.3*np.cos(a_)[:,None]*sd+r_*.92*np.sin(a_)[:,None]*nb);line.append(c_p);bore.append((2.4 if name=='rock' else 2.2)/CONF['k']*np.cos(a_)[:,None]*sd+(1.9 if name=='rock' else 1.6)/CONF['k']*np.sin(a_)[:,None]*nb)
    neck=loft(ring);off=lambda x:loft([r0.mean(0)+(r0-r0.mean(0))*(1+x*1.0/np.linalg.norm(r0-r0.mean(0),axis=1)[:,None]) for r0 in ring])
    sock=(off(.15/CONF['k'])).trim_by_plane([0,0,1],float(zb+.02));foot_=m3.Manifold.cylinder(.12,.0392,.0392,64).scale([1,.72,1]).translate([p0[0],p0[1],zb-.104]);P[0]['p'],P[0]['i']=[np.array(x) for x in arr(bo-sock)]
    B_=B_-off(.15/CONF['k']).trim_by_plane([0,0,-1],float(-zb-.02)).translate([-c0[0],-c0[1],-(zb-H+.012)])
    for nm,m,c,rg in(('base',B_,'#17181f',.42),('plate',pl,'#d9a441',.22),('letters',le,'#17181f',.35),('lid',ld,'#17181f',.6)): add(nm,m.translate([c0[0],c0[1],zb-H+.012]),c,group='base',rough=rg)
    line=np.array(line);keep=[0]+[k for k in range(1,len(line)) if np.linalg.norm(line[k]-line[k-1])>.004];li=line[keep];bo_=[bore[k] for k in keep];li=np.r_[[li[0]-[0,0,.03]],li,[li[-1]+dr*.03]];bo_=[bo_[0]]+bo_+[bo_[-1]];neck=neck-loft([c_+q_ for c_,q_ in zip(li,bo_)])
    add('neck',neck,'#17181f',group='rod',rough=.3)
M=np.eye(4);M[:3,:3]=(Q@R if CONF['base'] else R);M[:3,3]=((T-o)@Q.T+o) if CONF['base'] else T
pickle.dump(dict(dx=dx,line=None if CONF['base'] is None else li,extra=EX,mag=MAG,M=M,back=back,cx=cx,cz=cz,w=w,hole=np.array(hole.exterior.coords),rod=None if not CONF['base'] else (c0[0],c0[1],zb),z0=z0,parts=P,k=CONF['k'],name=name,base=CONF['base'],roll=CONF.get('roll',0),pitch=CONF.get('pitch',0),top=np.array(top),up=np.array(up),mid=T+R@b.c,ram=ram),open(f'{WORK}/art/{name}.pkl','wb'))
print(name,round(time.time()-t0,1),'s',len(P),'parts',[(q['name'],len(q['i'])) for q in P][:9])
