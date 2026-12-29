from core import *
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely import affinity as af
from shapely.geometry import box as rect
def words(txt,h):
    """Text as outlines, h tall for a capital, its middle at 0,0."""
    f=TTFont(f'{REPO}/brand/font/woff2/Manguito-Black.woff2');gs=f.getGlyphSet();cm=f.getBestCmap();x=0;out=None;up=f['OS/2'].sCapHeight or 700
    for ch in txt:
        g=cm[ord(ch)];pen=DecomposingRecordingPen(gs);gs[g].draw(pen);cur=None;cs=[]
        for op,a in pen.value:
            if op=='moveTo': cs.append([a[0]]);cur=a[0]
            elif op=='lineTo': cs[-1].append(a[0]);cur=a[0]
            elif op=='curveTo':
                p=np.array([cur,*a],float);t=np.linspace(0,1,14)[1:,None];cs[-1]+=((1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3]).tolist();cur=a[-1]
            elif op=='qCurveTo':
                pts=[np.array(q,float) for q in a];c0=np.array(cur,float)
                for i in range(len(pts)-1):
                    e=pts[-1] if i==len(pts)-2 else (pts[i]+pts[i+1])/2;t=np.linspace(0,1,10)[1:,None];cs[-1]+=((1-t)**2*c0+2*(1-t)*t*pts[i]+t*t*e).tolist();c0=e
                cur=a[-1]
        for c in cs:
            if len(c)>2:
                q=af.translate(Polygon(c).buffer(0),x,0);out=q if out is None else out.symmetric_difference(q)
        x+=gs[g].width
    k=h/up;out=af.scale(out,k,k,origin=(0,0));b=out.bounds;return af.translate(out,-(b[0]+b[2])/2,-h/2)
def loft(rings):
    n=len(rings[0]);v=np.concatenate(rings+[[rings[0].mean(0)],[rings[-1].mean(0)]]);f=[];m=len(rings)
    for i in range(m-1):
        a=np.arange(n);b_=(a+1)%n;f+=np.c_[i*n+a,i*n+b_,(i+1)*n+b_].tolist()+np.c_[i*n+a,(i+1)*n+b_,(i+1)*n+a].tolist()
    a=np.arange(n);b_=(a+1)%n;f+=np.c_[np.full(n,m*n),b_,a].tolist()+np.c_[np.full(n,m*n+1),(m-1)*n+a,(m-1)*n+b_].tolist();return man(v,f)
def squircle(r,e=3.4,n=360):
    a=np.linspace(0,2*np.pi,n,endpoint=False);c,s=np.cos(a),np.sin(a);return np.c_[r*np.sign(c)*abs(c)**(2/e),r*np.sign(s)*abs(s)**(2/e)]
def ext(poly,h):
    m=m3.Manifold()
    for g in getattr(poly,'geoms',[poly]):
        g=shapely.geometry.polygon.orient(g);m=m+m3.Manifold.extrude(m3.CrossSection([np.array(r.coords)[:-1].tolist() for r in [g.exterior,*g.interiors]]),h)
    return m
def slab(P,h,r,n=8):
    """An outline h tall with a rounded top border of radius r, as one smooth skin."""
    m=360;out=[]
    for z,x in [(0,0)]+[(h-r+r*np.sin(a),r*(1-np.cos(a))) for a in np.linspace(0,np.pi/2,n)]:
        g=P.buffer(-x,64).exterior;c=P.centroid;a=np.linspace(0,2*np.pi,m,endpoint=False);far=2.;q=[]
        for t in a:
            e=shapely.geometry.LineString([(c.x,c.y),(c.x+far*np.cos(t),c.y+far*np.sin(t))]).intersection(g);q.append((e.x,e.y))
        out.append(np.c_[q,np.full(m,z)])
    return loft(out)
def plinth(name,r=.43,H=.25,slope=21):
    """One base for everybody: a soft block that leans back at the front, its name plate, letters, and the lid of the weight chamber."""
    n=720;a=np.linspace(0,2*np.pi,n,endpoint=False);s=np.radians(slope);top=H-.012;e=3.4;R0=r*(abs(np.cos(a))**e+abs(np.sin(a))**e)**(-1/e);face=lambda z:r-.034-(z-.03)*np.tan(s)
    def ring(z,o):
        """The outline at one height: the block and the leaning front, melted into each other."""
        k=.085;f=np.maximum(-np.sin(a),1e-3);A=R0+o;B=(face(z)+o)/f;h=np.clip(.5+.5*(B-A)/k,0,1);d=B+(A-B)*h-k*h*(1-h);return np.c_[d*np.cos(a),d*np.sin(a),np.full(n,z)]
    arc=lambda x0,z0,b,a0,a1,m:[(x0+b*np.cos(t),z0+b*np.sin(t)) for t in np.linspace(a0,a1,m)];R=.036
    prof=[(-.022,0),(-.022,.018)]+arc(-.012,.030,.012,-np.pi/2,0,12)+[(0,z) for z in np.linspace(.03,top-R,24)[1:]]+arc(-R,top-R,R,0,np.pi/2,24)[1:]
    B=loft([ring(z,o) for o,z in prof]);nn=np.array([0,-np.cos(s),np.sin(s)]);u=np.array([0,np.sin(s),np.cos(s)]);zm=.128;mid=np.array([0,-face(zm),zm]);pw,ph=.46,.112
    M=np.c_[[1,0,0],u,nn];place=lambda m,h:m.transform(np.c_[M,mid+nn*h].tolist());P=rect(-pw/2+.03,-ph/2+.03,pw/2-.03,ph/2-.03).buffer(.03,64)
    B=B-place(ext(P.buffer(.0018,64),.2),-.018);plate=place(slab(P,.026,.006),-.018)
    w=words(name,.054);b=w.bounds;w=af.translate(w,-(b[0]+b[2])/2,-(b[1]+b[3])/2);k=min(1,(pw-.085)/(b[2]-b[0]),(ph-.046)/(b[3]-b[1]));w=af.scale(w,k,k,origin=(0,0)).buffer(.0014,32)
    rim=P.buffer(-.0095,64).difference(P.buffer(-.0195,64));letters=place(ext(w,.0135)+ext(rim,.0115),.0055)
    ch=loft([np.c_[squircle(r-.085),np.full(360,z)] for z in(.026,H-.075)]);ch=ch.trim_by_plane((-nn).tolist(),float(-(nn@mid-.045)))
    lip=loft([np.c_[squircle(r-.075),np.full(360,z)] for z in(-.01,.026)]);lid=loft([np.c_[squircle(r-.0772),np.full(360,z)] for z in(.004,.0245)])
    return B-ch-lip,plate,letters,lid
