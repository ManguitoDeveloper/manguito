from core import *
from trimesh.ray.ray_pyembree import RayMeshIntersector
from scipy.interpolate import CubicSpline
from scipy import ndimage as nd
def welded(p,i,tol=1e-4):
    k=np.unique(np.round(np.asarray(p)/tol).astype(int),axis=0,return_index=True,return_inverse=True);m=trimesh.Trimesh(np.asarray(p)[k[1]],k[2].reshape(-1)[np.asarray(i)],process=True);m.update_faces(m.nondegenerate_faces());m.remove_unreferenced_vertices();return m
def groups(m,link):
    """Points that belong to the same small thing, even when its faces are loose."""
    t=cKDTree(m.vertices);e=np.r_[t.query_pairs(link,output_type='ndarray').reshape(-1,2),m.edges_unique];n=len(m.vertices);lab=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)))[1];return [m.vertices[lab==k] for k in range(lab.max()+1)]
def roundring(m,times=8,drop=0,out=0):
    """A ring made of flat pieces, made round again. Its profile stays the same."""
    v=m.vertices;c=v.mean(0);ax=np.linalg.svd(v-c,full_matrices=False)[2];u=(v-c)@ax.T;a=np.arctan2(u[:,1]/np.ptp(u[:,1]),u[:,0]/np.ptp(u[:,0]));o=np.argsort(a);cut=np.nonzero(np.diff(a[o])>.012)[0]+1;cols=np.split(o,cut)
    if len(cols)>2 and a[o[0]]+2*np.pi-a[o[-1]]<.012: cols[0]=np.r_[cols[-1],cols[0]];cols.pop()
    n=len(cols[0])
    if len({len(x) for x in cols})!=1 or n<3: return None
    g=[];last=None
    for x in cols:
        q=v[x];mid=q.mean(0);rd=(mid-c)-((mid-c)@ax[2])*ax[2];rd/=np.linalg.norm(rd)
        if last is None: q=q[np.argsort(np.arctan2((q-mid)@ax[2],(q-mid)@rd))]
        else: q=q[[np.linalg.norm(q-mid-w,axis=1).argmin() for w in last]]
        last=q-mid;g.append(q)
    g=np.array(g);g=g.mean(1,keepdims=True)+(g-g.mean(1,keepdims=True))*1.;up=ax[2]*np.sign(ax[2][2]);g=g-up*drop*((g-g.mean(1,keepdims=True))@up<0)[:,:,None] if drop else g;rd=g-c;rd-=(rd@ax[2])[:,:,None]*ax[2];rm=rd.mean(1,keepdims=True);far_=((rd-rm)*rm).sum(2)>0;g=g+(rm/np.linalg.norm(rm,axis=2,keepdims=True))*out*far_[:,:,None];N=len(g);w=CubicSpline(np.arange(N+1),np.concatenate([g,g[:1]]),bc_type='periodic')(np.arange(N*times)/times);N*=times;i,j=np.meshgrid(np.arange(N),np.arange(n),indexing='ij');q=lambda i,j:(i%N)*n+j%n
    f=np.r_[np.c_[q(i,j).ravel(),q(i+1,j).ravel(),q(i+1,j+1).ravel()],np.c_[q(i,j).ravel(),q(i+1,j+1).ravel(),q(i,j+1).ravel()]];r=trimesh.Trimesh(w.reshape(-1,3),f,process=False)
    if r.volume<0: r.invert()
    return r
def capped(m):
    """Closes the open ends of a tube with round ends that follow its own outline."""
    u,k=np.unique(m.edges_sorted,axis=0,return_counts=True);e=m.edges[np.isin(m.edges_sorted@[1,len(m.vertices)],u[k==1]@[1,len(m.vertices)])]
    if not len(e): return m
    nx=dict(e.tolist());v=[m.vertices];f=[m.faces];n0=len(m.vertices)
    while nx:
        s0,c=nx.popitem();loop=[s0]
        while c!=s0: loop.append(c);c=nx.pop(c)
        q=m.vertices[loop];mid=q.mean(0);n=len(q);ax=np.linalg.svd(q-mid,full_matrices=False)[2][2];r=np.linalg.norm(q-mid,axis=1).mean();near=m.triangles_center[np.isin(m.faces,loop).any(1)].mean(0);ax=ax if (near-mid)@ax<0 else -ax;prev=np.array(loop)
        for t in np.linspace(0,np.pi/2,8)[1:-1]: cur=n0+np.arange(n);v.append(mid+(q-mid)*np.cos(t)+ax*r*np.sin(t));n0+=n;f+=[np.c_[np.roll(prev,-1),prev,cur],np.c_[np.roll(prev,-1),cur,np.roll(cur,-1)]];prev=cur
        v.append([mid+ax*r]);f.append(np.c_[np.roll(prev,-1),prev,np.full(n,n0)]);n0+=1
    return trimesh.Trimesh(np.concatenate(v),np.concatenate(f),process=True)
def topped(m,mm):
    """Closes the hole in the crown so the top is one smooth curve."""
    v=m.vertices.copy();c=(v.min(0)+v.max(0))/2;g=np.linspace(-14,14,113)*mm;X,Y=np.meshgrid(g,g);x0=v[v[:,2]>v[:,2].max()-3*mm].mean(0);o=np.c_[(x0[0]+X).ravel(),(x0[1]+Y).ravel(),np.full(X.size,v[:,2].max()+.1)];R=RayMeshIntersector(trimesh.Trimesh(v*100,m.faces,process=False));l,r_,_=R.intersects_location(o*100,np.tile([0,0,-1.],(len(o),1)),multiple_hits=False);z=np.full(len(o),-9.);z[r_]=l[:,2]/100
    top=z.reshape(X.shape);med=nd.maximum_filter(top,41);lab,k=nd.label(top<med-3*mm);best=max((j for j in range(1,k+1) if not (set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))&{j})),key=lambda j:(lab==j).sum());hole=lab==best;hc=np.array([(x0[0]+X)[hole].mean(),(x0[1]+Y)[hole].mean()]);rad=np.sqrt(hole.sum()/np.pi)*(g[1]-g[0])
    ro=lambda p:np.hypot(p[:,0]-hc[0],p[:,1]-hc[1]);a=ro(o);ring=(a>rad+2.2*mm)&(a<rad+7*mm)&(z>-8);bas=lambda p:np.stack([((p[:,0]-hc[0])/rad)**i*((p[:,1]-hc[1])/rad)**j for i in range(5) for j in range(5-i)],-1);cf=np.linalg.lstsq(bas(o[ring]),z[ring],rcond=None)[0];fit=lambda p:bas(p)@cf
    print('hole in the crown mm',round(rad/mm,1),'fit off by mm',round(abs(fit(o[ring])-z[ring]).max()/mm,2))
    R_=rad+2.6*mm;n=128;rr=np.r_[np.linspace(0,1,26)[1:]*R_,R_+.25*mm,R_+.5*mm];t=np.arange(n)*2*np.pi/n;pts=np.r_[[[hc[0],hc[1]]],np.concatenate([hc+q*np.c_[np.cos(t),np.sin(t)] for q in rr])];zt=fit(pts);zt[-n:]-=.12*mm;zt[-2*n:-n]-=.03*mm;hi=np.c_[pts,zt];lo=np.c_[pts,zt-3.2*mm];N=len(pts);i=np.arange(n);j=(i+1)%n;f=[np.c_[np.zeros(n,int),1+i,1+j]]
    for k in range(len(rr)-1): p0,p1=1+k*n,1+(k+1)*n;f+=[np.c_[p0+i,p1+i,p1+j],np.c_[p0+i,p1+j,p0+j]]
    f=np.concatenate(f);e=1+(len(rr)-1)*n;cap=man(np.r_[hi,lo],np.r_[f,f[:,::-1]+N,np.c_[e+j,e+i,e+N+i],np.c_[e+j,e+N+i,e+N+j]]);cut=m3.Manifold.cylinder(1,R_,R_,n).translate([hc[0],hc[1],float(zt.min()-2.5*mm)])
    p_,i_=arr(man(v,m.faces)-cut+cap);return trimesh.Trimesh(p_,i_,process=True)
class Skin:
    """The outside of a hat, to set small things on it."""
    def __init__(s,ms):
        s.m=trimesh.util.concatenate(ms);s.r=RayMeshIntersector(trimesh.Trimesh(s.m.vertices*100,s.m.faces,process=False));s.q,fi=trimesh.sample.sample_surface(s.m,400000,seed=1);s.n=s.m.face_normals[fi];s.t=cKDTree(s.q)
    def out(s,c):
        _,j=s.t.query(c,k=12);n=s.n[j].mean(0);return n/np.linalg.norm(n)
    def at(s,p,n,far=.12):
        """How high each point is over the skin, along n."""
        p=np.atleast_2d(p);l,r,_=s.r.intersects_location((p+n*far)*100,np.tile(-n,(len(p),1)),multiple_hits=False);h=np.full(len(p),np.nan);h[r]=((p[r]-l/100)*n).sum(1);return h
def turned(a,b):
    """The shortest turn that takes one direction to another."""
    w=np.cross(a,b);k=np.array([[0,-w[2],w[1]],[w[2],0,-w[0]],[-w[1],w[0],0]]);return np.eye(3)+k+k@k/(1+a@b)
def seated(q,skin,mm,deep=.4,turn=True,proud=.55):
    """A small thing whose back goes into the skin all round, turned to lie along it."""
    h=trimesh.Trimesh(q).convex_hull;v=h.vertices.copy();c=v.mean(0);n=skin.out(c);size=np.ptp(v,axis=0).max()
    if turn:
        j=skin.t.query_ball_point(c-n*skin.at(c,n)[0],size*.55);n=skin.n[j];n=n[n@skin.out(c)>.3].mean(0);n/=np.linalg.norm(n);ax=np.linalg.svd(v-c,full_matrices=False)[2][2];ax=ax if ax@n>0 else -ax;v=(v-c)@turned(ax,n).T+c
    z=v@n;low=z<(z.min()+z.max())/2;a=skin.at(v,n)
    if turn: w=trimesh.Trimesh(v,h.faces,process=False).convex_hull;p,_=trimesh.sample.sample_surface(w,3000,seed=1);p=p[p@n>np.percentile(v@n,75)];s=proud*mm-np.nanmin(skin.at(p,n));v+=n*s;a=a+s
    v[low]-=n*max(np.nanmax(a[low])+deep*mm,0);return trimesh.Trimesh(v,h.faces,process=False).convex_hull,n
def stitch(q,skin,mm,r=.42,up=.1):
    """One stitch, half inside the cloth."""
    c=q.mean(0);ax=np.linalg.svd(q-c,full_matrices=False)[2][0];l=np.ptp((q-c)@ax)/2;n=skin.out(c);ax=ax-n*(ax@n);ax/=np.linalg.norm(ax);c=c-n*(skin.at(c,n)[0]-up*mm)
    m=trimesh.creation.capsule(height=max(2*l-2*r*mm,.2*mm),radius=r*mm,count=[12,12]);m.apply_translation(-m.vertices.mean(0));m.apply_transform(np.r_[np.c_[trimesh.geometry.align_vectors([0,0,1],ax)[:3,:3],c],[[0,0,0,1]]]);return m,n
def nearest(m,x,cut):
    """Exact distance from points to a surface, up to cut."""
    q,fi=trimesh.sample.sample_surface(m,int(m.area*22+4000),seed=3);d,j=cKDTree(np.r_[q,m.vertices]).query(x,k=4,distance_upper_bound=cut+.4,workers=2);vf=np.zeros(len(m.vertices),int);vf[m.faces.ravel()]=np.repeat(np.arange(len(m.faces)),3);own=np.r_[fi,vf,0];ok=np.isfinite(d[:,0]);out=np.full(len(x),cut+1.)
    y=x[ok];best=d[ok,0]
    for k in range(4):
        g=np.isfinite(d[ok,k]);c=trimesh.triangles.closest_point(m.triangles[own[j[ok,k][g]]],y[g]);best[g]=np.minimum(best[g],np.linalg.norm(c-y[g],axis=1))
    out[ok]=best;return out
def smoothsolid(meshes,s=.25,fat=0,close=.4):
    """Everything that belongs together as one closed, smooth solid, fat bigger all round. Small gaps are closed."""
    m=trimesh.util.concatenate(meshes);R=fat+close;lo=m.vertices.min(0)-R-4*s;n=np.ceil((m.vertices.max(0)+R+4*s-lo)/s).astype(int)
    def field(w,iso,band):
        q,_=trimesh.sample.sample_surface(w,int(w.area*40+4000),seed=5);far=np.ones(n,bool);far[tuple(np.round((np.r_[q,w.vertices]-lo)/s).astype(int).T)]=False;e=nd.distance_transform_edt(far,sampling=s).astype(np.float32);ix=np.argwhere(abs(e-iso)<band);F=e;F[tuple(ix.T)]=np.concatenate([nearest(w,lo+c*s,iso+band+.3) for c in np.array_split(ix,max(1,len(ix)//400000))]);return F
    def skin(F):
        v,f,_,_=measure.marching_cubes(F,0,spacing=(s,)*3);w=trimesh.Trimesh(v+lo,f[:,::-1],process=True);b=[c for c in w.split(only_watertight=True) if abs(c.volume)>1.5];[c.invert() for c in b if c.volume<0];return trimesh.util.concatenate(b)
    F=field(m,R,.7)-R;lab,_=nd.label(F>0);F[(F>0)&(lab!=lab[0,0,0])]=-s;one=skin(F);D=field(one,close,.7);ins=F<=0;G=np.where(ins,close-D,close+D);w=skin(nd.gaussian_filter(G.astype(np.float32),.8));return m3.Manifold.batch_boolean([man(c.vertices,c.faces) for c in w.split(only_watertight=True)],m3.OpType.Add).simplify(.008)
