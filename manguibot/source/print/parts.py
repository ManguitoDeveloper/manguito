from core import *
import pickle,time
from hats import smoothsolid,welded
from scipy import ndimage as nd
name=sys.argv[1];t0=time.time();d=pickle.load(open(f'{WORK}/art/{name}.pkl','rb'));K=d['k'];C=.15;os.makedirs(f'{WORK}/parts',exist_ok=True)
M=d['M'].copy();M[:3,3]*=K;Mi=np.linalg.inv(M);bot=name in('rock','bookend')
G={};BITS=[(b[0]*K+b[2]*.6,b[1]) for q in d['parts'] for b in q.get('bits',[])]
for q in d['parts']:
    if 'bits' in q: continue
    G.setdefault(q['name'] if q['group'] in('body','screen','base','rod') else q['group'],[]).append((q['p']*K,q['i'],q['col']))
one=lambda n:man(*G[n][0][:2])
def solid(items,s=.25,fat=0): return smoothsolid([welded(p,i,1e-3) for p,i,_ in items],s,fat)
def grow(m,x):
    """The same solid, x bigger all round (cheap: along its own normals)."""
    p,i=arr(m);w=trimesh.Trimesh(p,i,process=True);v=w.vertices+w.vertex_normals*x;return man(v,w.faces)
def cyl(a,axis,r,h,seg=64):
    axis=np.array(axis,float)/np.linalg.norm(axis);R_=trimesh.geometry.align_vectors([0,0,1],axis)[:3,:3];return m3.Manifold.cylinder(h,r,r,seg).transform(np.c_[R_,np.array(a,float)].tolist())
def noscraps(m,c,box=11,r=.42,s=.12):
    """Near c, takes off everything thinner than 2r: feather edges and crumbs a cut leaves behind."""
    from skimage import measure,draw
    n=int(2*(box+2)/s);lo=np.asarray(c)-box-2;I=np.zeros((n,n,n),bool)
    for k in range(n):
        for q in m.slice(float(lo[2]+k*s)).to_polygons(): I[:,:,k]^=draw.polygon2mask((n,n),(np.asarray(q)-lo[:2])/s)
    E=nd.distance_transform_edt(I,sampling=s)>r;D=(nd.distance_transform_edt(~E,sampling=s)-r-.1).astype(np.float32);v,f,_,_=measure.marching_cubes(np.pad(D,1,constant_values=1),0,spacing=(s,)*3);w=trimesh.Trimesh(v+lo-s,f,process=True)
    if w.volume<0: w.invert()
    w=man(w.vertices,w.faces);b=m3.Manifold.cube([2*box]*3,True).translate(np.asarray(c).tolist());out=m-(b-w);return max(out.decompose(),key=lambda x:x.volume())
loc=lambda x,y,z:(M@np.array([x*K,y*K,z*K,1.]))[:3];dirn=lambda *v:M[:3,:3]@np.array(v,float)
PARTS={};col={};way=seat_=None
body=one('body');screen=one('screen');fwd=dirn(0,-1,0)
for x,z in d['mag']: body=body-cyl(loc(x,d['back'],z)-fwd*3.2,fwd,3.1,20)
hz=d['hole'][:,1].min();c=loc(d['cx'],0,hz);yb=d['back']-.02;nail=m3.Manifold.sphere(1,48).scale([7,4,1.9]).transform(np.c_[M[:3,:3],loc(d['cx'],-.405 if bot else -.39,hz)].tolist())
arms={}
for s in 'lr':
    p,i,_=G[f'arm-{s}'][0];arms[s]=man(p,i)
axis_up=np.array(d['up']);top=G['top'];st=man(*top[0][:2]);leaves=[man(*x[:2]) for x in top[1:]]
foot=top[0][0];foot=foot[(foot@axis_up)<(foot@axis_up).min()+2].mean(0);pr=2.0;L=11 if bot else 0
bodyfull=body
if bot: body=body-grow(st,C)
hat=None
if 'hat' in G:
    hat=solid(G['hat'],fat=.6)+m3.Manifold.batch_boolean([man(*b) for b in BITS],m3.OpType.Add);bf=grow(one('body'),.2)+man(*[G['screen'][0][k] for k in(0,1)])
    hat=hat-bf;hat=max(hat.decompose(),key=lambda x:x.volume())
    ray=trimesh.Trimesh(*arr(one('body')),process=False);z=ray.ray.intersects_location([foot+[0,0,60]],[[0,0,-1]])[0][:,2].max();L=foot[2]-z+6
peg=cyl(foot+axis_up*1.0 if bot else foot+[0,0,1.],-axis_up if bot else [0,0,-1],pr,(L if bot else L+1));hole=cyl(foot+(axis_up*1.0 if bot else np.array([0,0,1.])),-axis_up if bot else [0,0,-1],pr+C,(L if bot else L+1)+.6)
body=body-hole
if hat is not None:
    cap=hat^cyl(foot-[0,0,40],[0,0,1],14,120,96);cap=max(cap.decompose(),key=lambda x:x.volume());seat_=m3.Manifold.batch_boolean([cap.translate([0,0,-1.2*k]) for k in range(20)],m3.OpType.Add)-grow(bodyfull,.15)-grow(man(*[G['screen'][0][k] for k in(0,1)]),.3)
    seat_=max(seat_.decompose(),key=lambda x:x.volume());way=hole+grow(st,C);way=m3.Manifold.batch_boolean([way.translate([0,0,.5*k]) for k in range(40)],m3.OpType.Add);hat=hat+seat_;hat=max(hat.decompose(),key=lambda x:x.volume())-way
st=st+peg
for l in leaves: st=st-grow(l,.1)
st=max(st.decompose(),key=lambda x:x.volume())
for s in arms: 
    body=body-grow(arms[s],C)
    root=arms[s]
if 'belt' in G:
    belt=solid(G['belt'],fat=.65)-grow(one('body'),.12)
    for s in arms: belt=belt-grow(arms[s],.2)
    ps=sorted(belt.decompose(),key=lambda x:-x.volume());belt=ps[0];extra=[x for x in ps[1:] if x.volume()>4];PARTS['belt']=belt
    for k,x in enumerate(extra): PARTS[f'belt-bit{k+1}']=x
if 'tool' in G:
    tl=solid(G['tool']);arm=arms['r'];a=arr(arm)[0];p=np.concatenate([x[0] for x in G['tool']]);I=tl^arm;q=arr(I)[0];cen=q.mean(0)
    near=arr(tl)[0];near=near[np.linalg.norm(near-cen,axis=1)<9.5];ax=np.linalg.svd(near-near.mean(0),full_matrices=False)[2][0];far=p[np.linalg.norm(p-cen,axis=1).argmax()];ax=ax*np.sign((far-cen)@ax)
    cut=tl-grow(arm,.12);ps=sorted(cut.decompose(),key=lambda x:-x.volume());main=noscraps(ps[0],cen);r=1.7;mn=(arr(main)[0]-cen)@ax;start=mn.min();c0=near.mean(0);c0=c0+ax*((cen-c0)@ax)
    pin=cyl(c0-ax*4.0,ax,r,max(start,0)+4+3.5);main=main+(pin);main=max(main.decompose(),key=lambda x:x.volume());ph=cyl(c0-ax*4.6,ax,r+C,60)
    end=[x for x in ps[1:] if x.volume()>3];arm=arm-(ph);PARTS['tool']=main
    for x in end: arm=arm+(x+cyl(c0-ax*4.7,-ax,1.5,max(4.7,1)));
    arms['r']=max(arm.decompose(),key=lambda x:x.volume());print(name,'tool pieces',[round(x.volume(),1) for x in ps][:5],'hand gap',round(float(start),1))
LR=2.5 if bot else 1.5;OUT=dict(leds=[loc(d['cx']+s*d['dx'],d['back'],d['cz']) for s in(-1,1)],r=LR);mid=loc(d['cx'],d['back'],d['cz']);side=dirn(1,0,0);high=dirn(0,0,1)
def box(c,e,size): return m3.Manifold.cube(size,True).transform(np.c_[np.array(e).T,np.asarray(c)].tolist())
def between(a,b,r): a,b=np.array(a),np.array(b);return cyl(a,b-a,r,np.linalg.norm(b-a),40)+m3.Manifold.sphere(r,40).translate(b.tolist())+m3.Manifold.sphere(r,40).translate(a.tolist())
for c in OUT['leds']: body=body-cyl(c+fwd*2,-fwd,LR+.55,11)
body=body-box(mid-fwd*2.2,(side,fwd,high),[2*d['dx']*K,5.4,4.2])
def screwed(p,up_,lid,z1,z2):
    """A post for an M2 x 6 screw and the matching hole in the lid. z1 is the outside of the lid, z2 where the post starts."""
    a=np.array(p,float);a[2]=z2;b=a.copy();b[2]=z1;return cyl(a-[0,0,.5],[0,0,1],.8,7),cyl(b-[0,0,1],[0,0,1],1.2,20)+cyl(b-[0,0,1],[0,0,1],2.1,2.5)
if d['rod']:
    PARTS['base']=one('base');PARTS['plate']=one('plate')+one('letters');PARTS['lid']=one('lid');PARTS['neck']=one('neck');PARTS['base']=PARTS['base']-grow(one('neck'),.15);n0=M[:3,:3]@np.array([0,0,1.]);pb=arr(one('body'))[0]@n0;body=body.trim_by_plane(n0.tolist(),float(pb.min()+1.3));ROD=None
    wire=np.array(d['line'])*K;tip=wire[-2]-(wire[-1]-wire[-2])*.4;body=body-between(tip,mid-fwd*2.6,2.2);o=np.array(d['rod'])*K-[0,0,.238*K];bs=PARTS['base'];zf,zt=.026*K,.175*K;bz=max((zf+zt)/2,zf+6.3);Y=float(arr(bs)[0][:,1].max()-o[1]);kw=.125*K;kh=4.3 if not bot else 5.0;seat=Y-10.95
    slab=lambda w,h,y0,y1:m3.Manifold.hull_points([(o+[x*(w-1.2)+np.cos(t)*1.2,y,bz+z_*(h-1.2)+np.sin(t)*1.2]).tolist() for x in(-1,1) for z_ in(-1,1) for y in(Y+y0,Y+y1) for t in np.linspace(0,2*np.pi,24,endpoint=False)])
    span=lambda x,y0,y1,z0_,z1_:box(o+[0,(y0+y1)/2,(z0_+z1_)/2],np.eye(3),[2*x,abs(y1-y0),z1_-z0_])
    PARTS['key']=(bs^slab(kw,kh,-3.4,3))+slab(kw+1.4,kh+1.3,-4.2,-3.15)+cyl(o+[0,Y-4.1,bz],[0,-1,0],2.6,1.3)
    np_=np.array(d['line'][0])*K;low=o[2]+zt+1.0;PARTS['neck']=PARTS['neck'].trim_by_plane([0,0,1],float(low))
    hold_=span(9,seat,seat-3,zf+.4,zt+1)-cyl(o+[0,Y,bz],[0,-1,0],4.15,30)-span(4.15,seat+1,seat-4,0,bz)
    bs=bs-slab(kw+2,kh+1.7,-11,-3.0)-span(kw+2,Y-3.0,Y-11,zf+.2,bz)-span(kw+2,Y-4.95,Y-11,-3,bz)-slab(kw+.35,kh+.35,-6,3)-box([np_[0]-3,np_[1],o[2]+zt+.4],np.eye(3),[17,6.4,1.6])+hold_;PARTS['lid']=PARTS['lid']+span(kw+1.75,Y-5.2,Y-10,.004*K,zf)
    lid=PARTS['lid'];cuts=[];bosses=m3.Manifold()
    for x,y in((-.245*K,.245*K),(.25*K,-.215*K)):
        q=o+[x,y,0];s1,s2=screwed(q,1,lid,o[2]+.004*K,o[2]+zf+2.2);bs=bs+cyl(q+[0,0,zf+2.2],[0,0,1],3.3,zt-zf-1.2);bs=bs-s1;cuts.append(s2);boss=cyl(q+[0,0,.02*K],[0,0,1],4.1,zf-.02*K+2.05);bosses=bosses+boss.trim_by_plane([0,0,1],float(o[2]+.02*K))
    h0=o+[-2,-11 if bot else -12.4,.0245*K];rib=box(h0+[0,0,1],np.eye(3),[38,28,2])-box(h0+[0,0,1.5],np.eye(3),[35.7,25.7,4])-box(h0+[0,0,1.5],np.eye(3),[14,40,4]);lid=lid+(rib+box(h0+[0,0,-.4],np.eye(3),[38,28,.8]))
    PARTS['base']=bs;PARTS['lid']=lid;PARTS['boss']=bosses;OUT.update(holder=h0+[0,0,3.2],button=(o+[0,Y-10.45,bz],np.array([0,1.,0])),neck=low,chute=[[np_[0],np_[1],low],[np_[0]-3.5,np_[1],low-.4],[np_[0]-7.5,np_[1],o[2]+bz+1.5],[np_[0]-7.8,np_[1],o[2]+bz-3]],wire=[mid-fwd*2.6,*wire[::-4],h0+[14,6,6]])
else:
    z0=d['z0']*K;ch=m3.Manifold.sphere(1,96).scale([.27*K,.23*K,.30*K]).translate((loc(d['cx'],.2,.55)).tolist());ch=ch-grow(body.trim_by_plane((fwd).tolist(),float(loc(0,d['back'],.6)@fwd-7)),0) if 0 else ch
    block=m3.Manifold.cube([400,400,400],True).trim_by_plane((-fwd).tolist(),float(-(loc(0,d['back'],.6)@fwd-8)));ch=(ch^block).trim_by_plane([0,0,1],z0+4)
    for s in arms: ch=ch-grow(arms[s],3.5)
    ch=ch-grow(hole,3);ch=max(ch.decompose(),key=lambda x:x.volume());cx,cy=arr(body.slice_at_z(z0+.1) if 0 else body)[0][:,0:2][np.abs(arr(body)[0][:,2]-z0)<.02].mean(0)
    plug=lambda r,h:m3.Manifold.cylinder(h,r,r,96).translate([cx,cy,z0]);body=body-ch-plug(22,14)-plug(27.7,3);lid=plug(27.5,2.6)+plug(21.8,5);top_=np.array([cx,cy,z0+5]);lid=lid+((box(top_+[0,0,.8],np.eye(3),[38,28,2.4])-box(top_+[0,0,1.5],np.eye(3),[35.7,25.7,3])-box(top_+[0,0,1.5],np.eye(3),[14,40,3]))^plug(21.8,9));inside=np.array(loc(d['cx'],.2,.62));ROD=None
    body=body-between(mid-fwd*2.6,inside,2.4);rb=trimesh.Trimesh(*arr(one('body')),process=False);n_=-fwd*.88-np.array([0,0,.47]);n_/=np.linalg.norm(n_);P_=rb.vertices[(rb.vertices@n_).argmax()];B_=trimesh.geometry.align_vectors([0,0,1],n_)[:3,:3]
    kr=11.0;ring=np.array([P_ + n_*5 + B_ @ np.array([kr*np.cos(t),kr*np.sin(t),0]) for t in np.linspace(0,2*np.pi,36,endpoint=False)]);h_,_,_=rb.ray.intersects_location(ring,np.tile(-n_,(36,1)),multiple_hits=False);dp=float(max((P_-h_)@n_))+2.4;print('tail tip',P_.round(1),'cap depth',round(dp,1))
    PARTS['key']=(one('body')^cyl(P_-n_*dp,n_,kr,dp+4))+cyl(P_-n_*(dp-.2),-n_,2.6,1.4);bp_=P_-n_*(dp+6.25);sh=bp_-n_*.5
    body=body-cyl(sh,n_,kr+.35,30)-cyl(sh+n_,-n_,4.15,14)-cyl(sh-n_*3.4,-n_,9,20)
    for s in(-1,1):
        q=np.array([cx+s*24.4,cy,0]);s1,s2=screwed(q,1,lid,z0,z0+3);post=cyl(q+[0,0,z0+3],[0,0,1],3.4,9);body=body+(post^grow(bodyfull,-1.))-s1;lid=lid-cyl(q+[0,0,z0+2.6],[0,0,1],3.7,12)-s2
    PARTS['lid']=lid;OUT.update(holder=top_+[0,0,3.2],button=(bp_,n_),wire=[mid-fwd*2.6,(mid+inside)/2,inside,np.array([cx+8,cy+4,z0+24]),top_+[14,6,6]]);print('bookend chamber',round(ch.volume()/1000),'cm3 | flat',round(np.ptp(arr(body)[0][np.abs(arr(body)[0][:,2]-z0)<.02],axis=0)[0]),'mm')
PARTS.update({'body':body,'screen':screen,'dots':one('dots')-grow(one('screen-back'),.1),'screen-back':one('screen-back'),'arm-l':arms['l'],'arm-r':arms['r'],'stem':st});PARTS.update({f'leaf{k+1 if len(leaves)>1 else ""}':l for k,l in enumerate(leaves)})
if hat is not None: PARTS['hat']=hat;OUT.update(way=arr(way),seat=arr(seat_-way))
WAYS=[np.array(v,float)/np.linalg.norm(v) for v in ((i-1,j-1,k-1) for i,j,k in np.ndindex(3,3,3)) if any(v)]
def relief(a,b,gap=.2):
    """Room for b inside a, the same on every side."""
    ab,bb=a.bounding_box(),b.bounding_box();lo_=[max(ab[k],bb[k])-1 for k in range(3)];hi_=[min(ab[k+3],bb[k+3])+1 for k in range(3)]
    if min(h-l for h,l in zip(hi_,lo_))<=0: return a
    b=(b^m3.Manifold.cube([h-l for h,l in zip(hi_,lo_)]).translate(lo_)).simplify(.05)
    for w in WAYS: a=(a-b.translate((w*gap).tolist())).simplify(.004)
    return a
for a_,b_ in(('body','neck'),('base','neck'),('base','plate'),('boss','base'),('hat','stem'),('hat','screen'),('tool','arm-r'),('body','arm-r'),('body','arm-l'),('body','stem'),('stem','leaf'),('stem','leaf1'),('stem','leaf2')):
    if a_ in PARTS and b_ in PARTS: tt=time.time();print('   joint',a_,b_,PARTS[a_].num_tri(),PARTS[b_].num_tri(),end=' ',flush=True);PARTS[a_]=relief(PARTS[a_],PARTS[b_]);print('->',PARTS[a_].num_tri(),round(time.time()-tt,1),'s',flush=True)
if 'boss' in PARTS: PARTS['lid']=PARTS['lid']+PARTS.pop('boss')-cuts[0]-cuts[1]
for n in list(PARTS):
    q=PARTS[n].simplify(.006 if n in('body','base','screen') else .012);full=q.volume();PARTS[n]=max(q.decompose(),key=lambda x:x.volume());gone=1-PARTS[n].volume()/full
    if gone>.01: print(name,'LOST',n,round(gone*100,1),'%')
pickle.dump(dict(parts={n:tuple(np.array(x) for x in arr(m)) for n,m in PARTS.items()},M=M,rod=ROD,k=K,light=OUT,extra=d['extra']),open(f'{WORK}/parts/{name}.pkl','wb'))
bad=[]
for n,m in PARTS.items():
    ps=m.decompose();b=m.bounding_box();print(f"{name:9}{n:10} pieces {len(ps)} {'' if len(ps)==1 else [round(x.volume(),1) for x in ps][:5]} {m.volume()/1000:7.2f} cm3  {b[3]-b[0]:.1f} x {b[4]-b[1]:.1f} x {b[5]-b[2]:.1f} mm")
ks=list(PARTS)
for i,a in enumerate(ks):
    for b_ in ks[i+1:]:
        v=(PARTS[a]^PARTS[b_]).volume()
        if v>.02: print('   CLASH',name,a,b_,round(v,2),'mm3')
print(name,round(time.time()-t0,1),'s')
