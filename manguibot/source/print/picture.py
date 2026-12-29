import os,sys,pickle
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from scene import *
a=sys.argv[sys.argv.index('--')+1:];IN,OUT,px,name,views=a[0],a[1],int(a[2]),a[3],a[4].split(',')
clear();sc=studio(px);lights(0,0);sc.eevee.taa_render_samples=24
def ramp(v,stops):
    x=[s[0] for s in stops];c=np.array([lin(s[1])[:3] for s in stops]);v=np.clip(v,0,1);return np.stack([np.interp(v,x,c[:,k]) for k in range(3)],1)
def vmat(r):
    n=f'vc{r}';m=bpy.data.materials.get(n)
    if m: return m
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED');at=t.nodes.new('ShaderNodeVertexColor');at.layer_name='paint';t.links.new(at.outputs['Color'],b.inputs['Base Color']);b.inputs['Roughness'].default_value=r;return m
d=pickle.load(open(f'{IN}/{name}.pkl','rb'));R=np.eye(3)
bd=next(q for q in d['parts'] if q['name']=='body')['p'];up=np.array(d['up'])
hb=bd@up
for q in d['parts']:
    if q.get('hidden'): continue
    p=q['p'];o=mesh(q['name'],p,q['i']);me=o.data
    if q['ramp']:
        f=q['frame'][0]
        if f=='local': h=p@up;v=(h-hb.min())/np.ptp(hb)
        else: h=p@up;v=(h-h.min())/max(np.ptp(h),1e-6)
        rgb=ramp(v,q['ramp'])
        if f=='arm-old':
            from mathutils.kdtree import KDTree
            sb=bd[::7];kd=KDTree(len(sb));[kd.insert(x,i_) for i_,x in enumerate(sb)];kd.balance();w=np.clip((np.array([kd.find(x)[2] for x in p])-.006)/.09,0,1)[:,None];w=w*w*(3-2*w);rgb=rgb*w+ramp((p@up-hb.min())/np.ptp(hb),next(x for x in d['parts'] if x['name']=='body')['ramp'])*(1-w)
        c=np.c_[rgb,np.ones(len(p))].astype(np.float32);l=me.color_attributes.new('paint','FLOAT_COLOR','POINT')
        if len(me.vertices)==len(p): l.data.foreach_set('color',c.ravel())
        me.materials.append(vmat(q['rough']))
    elif q['name']=='dots':
        m=mat(q['col'],q['rough']);bs_=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');bs_.inputs['Emission Color'].default_value=(.82,.92,1,1);bs_.inputs['Emission Strength'].default_value=1.1;me.materials.append(m)
    else: me.materials.append(mat(q['col'],q['rough']))
    me.set_sharp_from_angle(angle=math.radians(42))
al=np.concatenate([q['p'] for q in d['parts']]);ce=(al.min(0)+al.max(0))/2;sz=max(np.ptp(al,axis=0)[[0,2]].max(),1.25)*1.12
hand=lambda s:np.concatenate([q['p'] for q in d['parts'] if q['name']=='arm-'+s])
fc=np.concatenate([q['p'] for q in d['parts'] if q['name']=='screen']).mean(0)
V=dict(front=(ce,0,5,sz),three=(ce,-35,12,sz),left=(ce,35,12,sz),side=(ce,-90,6,sz),back=(ce,155,14,sz),face=(fc,-22,8,.85))
for s in 'lr':
    h=hand(s);k=h[(np.linalg.norm(h-bd.mean(0),axis=1)).argsort()[-600:]].mean(0);V['hand'+s]=(k,(40 if s=='l' else -40),12,.42);V['hand'+s+'2']=(k,(-10 if s=='l' else 10),-15,.42)
for s in 'lr':
    h=hand(s);c0=bd.mean(0);k=h[(np.linalg.norm(h-c0,axis=1)).argsort()[:400]].mean(0);V['sh'+s]=(k,(140 if s=='l' else -140),12,.5);V['sh'+s+'2']=(k,(35 if s=='l' else -35),25,.5)
bs=[q['p'] for q in d['parts'] if q['name'] in('base','plate')]
if bs: V['plate']=(np.concatenate(bs).mean(0),-20,22,1.05)
for v in views: c,az,el,z=V[v];shot(f'{OUT}/{name}-{v}.png',c,az,el,z)
