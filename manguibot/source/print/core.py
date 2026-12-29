import json,base64,os,sys,numpy as np,trimesh,manifold3d as m3
from scipy.spatial import cKDTree
from scipy import sparse
from scipy.sparse.linalg import spsolve
from skimage import measure
from shapely.geometry import Polygon
import shapely
HERE=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(f'{HERE}/../../..');WORK=f'{HERE}/work';PRINT=f'{REPO}/manguibot/3d/print'
NAMES=dict(rock='manguibot',bookend='bookend',builds='builder',designs='designer',explores='explorer')
def load(f):
    r={}
    for k,o in enumerate(json.load(open(f'{WORK}/shapes/{f}.json'))):
        g=lambda n,t:np.frombuffer(base64.b64decode(o[n]),t).reshape(-1,3)
        p=g('pos',np.float32).astype(float);r[f"{k}:{o['name'].split('/')[-1]}"]=dict(p=np.stack([p[:,0],-p[:,2],p[:,1]],1),i=g('idx',np.uint32).astype(int),c=o['color'])
    return r
ICO=trimesh.creation.icosphere(subdivisions=7)
def lap():
    e=ICO.edges_unique;n=len(ICO.vertices);w=np.ones(len(e));A=sparse.coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();d=np.asarray(A.sum(1)).ravel();return sparse.diags(1/d)@A-sparse.eye(n)
def radial(p,i,c):
    """How far the outside of a shape is from its middle, for every direction. NaN where there is none."""
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    R=RayMeshIntersector(trimesh.Trimesh(p*100,i,process=False));V=ICO.vertices;far=300.
    loc,ray,_=R.intersects_location(c*100+V*far,-V,multiple_hits=False);r=np.full(len(V),np.nan);r[ray]=((loc-c*100)*V[ray]).sum(1)/100;return r
def opening(hood,screen,cz):
    D=[]
    for k in(hood,screen):
        q,_=trimesh.sample.sample_surface(trimesh.Trimesh(k['p'],k['i']),1500000,seed=1);ix=((q[:,0]+.6)*250+.5).astype(int);iz=((q[:,2]-cz+.6)*250+.5).astype(int);ok=(ix>=0)&(ix<301)&(iz>=0)&(iz<301);y=np.full((301,301),9.);np.minimum.at(y,(iz[ok],ix[ok]),q[ok,1]);D.append(y)
    im=((D[1]<8)&(D[0]-D[1]>.12)).astype(float);c=max(measure.find_contours(im,.5),key=len);return np.c_[c[:,1]/250-.6,c[:,0]/250-.6+cz]
def fourier(poly,h=7,n=360):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(poly,axis=0),axis=1))];t=np.linspace(0,s[-1],2048,endpoint=False);z=np.interp(t,s,poly[:,0])+1j*np.interp(t,s,poly[:,1]);F=np.fft.fft(z)/2048;k=np.fft.fftfreq(2048,1/2048);F[abs(k)>h]=0
    a=np.arange(n)/n;w=sum(F[j]*np.exp(2j*np.pi*k[j]*a) for j in np.nonzero(F)[0]);return np.c_[w.real,w.imag]
class Body:
    """A smooth closed skin from the art, plus the outline of its screen, all in the art's own units."""
    def __init__(s,hood,screen,scale):
        s.k=scale;p=hood['p'];s.c=(p.min(0)+p.max(0))/2;s.c[1]=0.02
        V=ICO.vertices;rh=radial(hood['p'],hood['i'],s.c);rs=radial(screen['p'],screen['i'],s.c)
        c=opening(hood,screen,s.c[2]);mid=(p[:,0].min()+p[:,0].max())/2;P=Polygon(c).buffer(0);f=V[:,1]<0
        qs=s.c+V*np.nan_to_num(rs)[:,None];front=f&~np.isnan(rs)
        P=P.buffer(.01).buffer(-.01)
        s.mid=mid;s.out=fourier(c,11);s.out[:,0]=(s.out[:,0]);s.poly=Polygon(s.out)
        near=front&shapely.contains_xy(s.poly.buffer(.03),qs[:,0],qs[:,2]);deep=front&shapely.contains_xy(s.poly.buffer(-.05),qs[:,0],qs[:,2])
        L=lap();grow=near.astype(float)
        for _ in range(9): grow=((abs(L)@grow)>0).astype(float)
        near=(grow>0)&f;bad=np.isnan(rh)|(np.abs(L@np.nan_to_num(rh))>.01);bad=(abs(L)@bad.astype(float))>0;near|=bad
        B=L@L;r=np.where(near,np.nan_to_num(rs),np.nan_to_num(rh));un=np.nonzero(near)[0];kn=np.nonzero(~near)[0]
        w=sparse.diags(np.where(deep[un],2e-7,0));A=(B[:,un].T@B[:,un])+w;b=-(B[:,un].T@(B[:,kn]@r[kn]))+w@(r[un]);r=r.copy();r[un]=spsolve(A.tocsc(),b)
        for _ in range(12): r=r+.5*(L@r)
        s.r=r;s.V=V;s.q=s.c+V*r[:,None]
        fr=s.q[f];_,j=cKDTree(fr[:,[0,2]]).query(s.out,k=4);y=fr[j][:,:,1].mean(1);F=np.fft.rfft(y);F[7:]=0;s.curve=np.c_[s.out[:,0],np.fft.irfft(F,len(y)),s.out[:,1]]
        n=len(s.curve);fine=np.array([np.interp(np.arange(0,n,.1),np.arange(n+1),np.r_[s.curve[:,a],s.curve[:1,a]]) for a in range(3)]).T
        d,_=cKDTree(fine).query(s.q);inside=shapely.contains_xy(s.poly,s.q[:,0],s.q[:,2])&(V[:,1]<0);s.d=np.where(inside,-d,d)
    def skin(s,extra): return s.c+s.V*(s.r+extra)[:,None]
def man(p,i): 
    m=m3.Manifold(m3.Mesh(np.asarray(p,np.float32),np.asarray(i,np.uint32)))
    assert m.status()==m3.Error.NoError,m.status();return m
def prism(poly,y0,y1):
    """An outline in x and z pulled along y."""
    c=np.array(shapely.geometry.polygon.orient(poly).exterior.coords)[:-1];h=[c]+[np.array(shapely.geometry.polygon.orient(poly).interiors[k].coords)[:-1] for k in range(len(poly.interiors))]
    m=m3.Manifold.extrude(m3.CrossSection([a.tolist() for a in h]),y1-y0);return m.rotate([90,0,0]).translate([0,y1,0])
def arr(m): 
    k=m.to_mesh();return np.asarray(k.vert_properties)[:,:3],np.asarray(k.tri_verts)

def rigid(a,b):
    """The turn and move that takes one set of points to the other."""
    ca,cb=a.mean(0),b.mean(0);U,_,Vt=np.linalg.svd((a-ca).T@(b-cb));D=np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))]);R=Vt.T@D@U.T;return R,cb-R@ca

def switch(nut,push=0):
    """The 8 mm latching switch, from the maker's drawing. Zero is the back of its ring, the tip points up."""
    C_=m3.Manifold.cylinder;return C_(2.6,5.25,4.05,64)-C_(4,3.3,3.3,48).translate([0,0,.2]),C_(5.0-push,3.1,3.1,48),C_(.5,4.6,4.6,48).translate([0,0,-.5]),C_(2.1,5.55,5.55,6).translate([0,0,-nut-2.1]),C_(17.5,4,4,48).translate([0,0,-17.5])+C_(4.6,2.6,2.6,32).translate([0,0,-22])
