from core import *
import pickle,os
name=sys.argv[1];d=pickle.load(open(f'{WORK}/parts/{name}.pkl','rb'));O=f'{PRINT}/parts/{NAMES[name]}';os.makedirs(O,exist_ok=True);M=d['M'][:3,:3];Rb=M.T
def up(v): return trimesh.geometry.align_vectors(v,[0,0,1])[:3,:3]
fwd=M@np.array([0,-1.,0]);parts=dict(d['parts'])
for k,(f,c) in d['extra'].items():
    for n,(p,i) in(('screen',f),('dots',c)): q=p*d['k'];h=np.c_[q,np.ones(len(q))]@np.r_[np.c_[d['M'][:3,:3],d['M'][:3,3]],[[0,0,0,1]]].T;parts[f'{n}-{k}']=arr(man(h[:,:3],i).simplify(.006 if n=='screen' else .012))
def flat(p,i):
    """The turn that puts the biggest flat side down, else the flattest way to lie."""
    m=trimesh.Trimesh(p,i,process=False);T,pr=trimesh.poses.compute_stable_poses(m,n_samples=1);return T[0][:3,:3]
def unpinch(p,i):
    p=np.array(p,float);i=np.asarray(i);n=trimesh.Trimesh(p,i,process=False).vertex_normals;_,k,c=np.unique(np.round(p,3),axis=0,return_inverse=True,return_counts=True);k=k.ravel();t=c[k]>1;p[t]-=n[t]*.02;return p
rows=[]
for n,(p,i) in parts.items():
    if n.startswith('screen-back'): R=up(fwd)
    elif n.startswith(('screen','dots')): R=up(fwd)
    elif n in('body','hat','belt','stem','base') or n.startswith('belt-'): R=(Rb if n in('body','stem') and name!='bookend' else np.eye(3))
    elif n=='lid': R=np.eye(3)
    elif n=='plate': s=np.radians(21);R=up([0,-np.cos(s),np.sin(s)])
    elif n=='key': R=up(np.asarray(d['light']['button'][1])*(1 if name=='bookend' else -1))
    elif n=='neck': R=up([1,0,0])
    else:
        try: R=flat(p,i)
        except Exception: R=np.eye(3)
    q=p@R.T;q=q-[(q[:,0].min()+q[:,0].max())/2,(q[:,1].min()+q[:,1].max())/2,q[:,2].min()];m=trimesh.Trimesh(np.round(q,4),i,process=True)
    if not trimesh.load(trimesh.util.wrap_as_stream(m.export(file_type='stl')),file_type='stl').is_watertight:
        for tol in(.02,.04,.07):
            z_=man(q,i).simplify(tol);z_=max(z_.decompose(),key=lambda x:x.volume());a_=arr(z_);m=trimesh.Trimesh(np.round(unpinch(*a_),3),a_[1],process=True);m.update_faces(m.nondegenerate_faces());m.merge_vertices()
            if trimesh.load(trimesh.util.wrap_as_stream(m.export(file_type='stl')),file_type='stl').is_watertight: break
    m.export(f'{O}/{n}.stl')
    b=trimesh.load(f'{O}/{n}.stl');rng=np.random.default_rng(1);k=rng.choice(len(b.faces),4000,p=b.area_faces/b.area);o=b.triangles_center[k];nn=b.face_normals[k];from_=o-nn*.01
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    loc,ry,_=RayMeshIntersector(trimesh.Trimesh(b.vertices*20,b.faces,process=False)).intersects_location(from_*20,-nn,multiple_hits=False);t=np.linalg.norm(loc/20-from_[ry],axis=1);e=np.ptp(b.vertices,axis=0)
    rows.append((n,b.is_watertight,b.volume/1000,e,np.percentile(t,1),(t<.8).mean()*100,b.area_faces[(b.triangles_center[:,2]<.06)&(b.face_normals[:,2]<-.95)].sum()))
for r in rows: print(f"{name:9}{r[0]:14} closed {'yes' if r[1] else 'NO '} {r[2]:7.2f} cm3 {r[3][0]:6.1f} x{r[3][1]:6.1f} x{r[3][2]:6.1f} mm | thin 1% {r[4]:.2f} mm, under 0.8: {r[5]:.1f}% | flat on bed {r[6]:.0f} mm2")
