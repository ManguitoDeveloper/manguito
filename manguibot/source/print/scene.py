import bpy,json,base64,math,sys
import numpy as np
from mathutils import Vector
def load(f):
    out=[]
    for o in json.load(open(f)):
        p=np.frombuffer(base64.b64decode(o['pos']),np.float32).reshape(-1,3);p=np.stack([p[:,0],-p[:,2],p[:,1]],1)
        out.append(dict(o,p=p,i=np.frombuffer(base64.b64decode(o['idx']),np.uint32).reshape(-1,3)))
    return out
def lin(h): 
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def mat(h,rough=.45):
    n=f'{h}-{rough}';m=bpy.data.materials.get(n)
    if m: return m
    m=bpy.data.materials.new(n);m.use_nodes=True;b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=lin(h);b.inputs['Roughness'].default_value=rough;m.diffuse_color=lin(h);return m
def mesh(name,p,i,col=None,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata(p.tolist(),[],i.tolist());me.validate();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    if col: me.materials.append(mat(col))
    if smooth: me.shade_smooth()
    return o
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def studio(px,engine='BLENDER_EEVEE'):
    sc=bpy.context.scene;sc.render.engine=engine;sc.render.resolution_x=sc.render.resolution_y=px;sc.render.resolution_percentage=100;sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(.93,.93,.9,1);bg.inputs[1].default_value=.55
    return sc
def lights(c,r):
    for n,d,e,s in(('key',(-.7,-1,1.1),2.6,.25),('fill',(1,-.7,.3),.8,.6),('rim',(.4,1,.8),1.6,.3)):
        l=bpy.data.lights.new(n,'SUN');l.energy=e;l.angle=s;o=bpy.data.objects.new(n,l);bpy.context.scene.collection.objects.link(o);o.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler()
def shot(path,c,az,el,size):
    sc=bpy.context.scene;cam=bpy.data.objects.get('cam')
    if not cam: cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));sc.collection.objects.link(cam);cam.data.type='ORTHO';cam.data.clip_end=9000;sc.camera=cam
    a,e=math.radians(az),math.radians(el);d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)));c=Vector(c)
    cam.location=c+d*size*4;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=size;sc.render.filepath=path;bpy.ops.render.render(write_still=True)
