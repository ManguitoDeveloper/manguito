def mango_back(Y=.43,zc=.36,A=.14,wx=.17,wz=.15,under=.27,zb=.29,blunt=1.08,n=2.15,up=1.95,down=2.05):
    """one full mango back with a short blunt nub low down, like the drawing; replaces the long point; runs once per file.
    Y depth of the back, zc height where it is fullest, A/wx/wz/zb size and height of the nub, under how far its underside runs into the belly"""
    import numpy as np
    o=bpy.data.objects["Mascot_Hoodie_Shell"]
    if o.get("mango_back"): print("BACK already there"); return
    I=o.matrix_world.inverted(); P=np.array([tuple(o.matrix_world@v.co) for v in o.data.vertices]); z0,z1=P[:,2].min(),P[:,2].max()
    ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(max((x-a)/(b-a),0),1))
    def curve(z,k):
        h=(z-k)/(z1+.004-k) if z>k else (k-z)/(k-z0+.004)
        return max(1-min(h,1)**(up if z>k else down),0)**(1/(up if z>k else down))
    side=P[abs(P[:,1])<.12]; zs=np.linspace(z0+.03,z1-.03,40); xs=[abs(side[abs(side[:,2]-z)<.04][:,0]).max() for z in zs]; fit=np.polynomial.Polynomial.fit(zs,xs,7)
    for v,p in zip(o.data.vertices,P):
        if p[1]<=.02: continue
        z=float(np.clip(p[2],z0+.03,z1-.03)); q=min(abs(p[0])/(float(fit(z))*1.01),1); y=Y*curve(p[2],zc)*max(1-q**n,0)**(1/n)
        y+=A*math.exp(-((p[0]/wx)**2+((p[2]-zb)/(wz if p[2]>zb else under))**2)**blunt)
        w=ss(.02,.24,p[1])*ss(z0,z0+.05,p[2])*ss(-(z1-.005),-(z1-.30),-p[2]); q=o.matrix_world@v.co; q.y=p[1]+(y-p[1])*w; v.co=I@q
    o.data.update(); o["mango_back"]=Y; bpy.context.view_layer.update()
    c=bpy.data.objects["Mascot_Screen_Core"]; J=c.matrix_world.inverted(); moved=0
    for v in c.data.vertices:
        q=c.matrix_world@v.co
        if q.y>.02: q.y=.02+(q.y-.02)*.08; q.x*=.94; v.co=J@q; moved+=1
    c.data.update()
    print("BACK deepest",round(max((o.matrix_world@v.co).y for v in o.data.vertices),3),"inner points tucked in",moved)
def nub_weights(wx=.36,above=.34,under=.30,zb=.30,most=.8):
    """the two tail joints swing the nub and softly take the flank around it along"""
    o=bpy.data.objects["Mascot_Hoodie_Shell"]; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(max((x-a)/(b-a),0),1))
    G={n:o.vertex_groups[n] for n in ("Tail","Tail_Tip")}; T={g.index for g in G.values()}; bones={b.name for b in bpy.data.objects["Mascot_Rig"].data.bones}; body=o.vertex_groups["Body"]
    for v in o.data.vertices:
        p=o.matrix_world@v.co; w=most*ss(-.08,.42,p.y)*math.exp(-(p.x/wx)**2-((p.z-zb)/(above if p.z>zb else under))**2); w=0 if w<2e-3 else w; e=w*.6*ss(.44,.56,p.y)
        R=[(g.group,g.weight) for g in v.groups if g.group not in T and o.vertex_groups[g.group].name in bones]; t=sum(q for _,q in R)
        if t<1e-6: R=[(body.index,1.)]; t=1.
        for i,q in R: o.vertex_groups[i].add([v.index],q/t*(1-w),"REPLACE")
        for n,q in (("Tail",w-e),("Tail_Tip",e)): G[n].add([v.index],q,"REPLACE") if q>1e-3 else G[n].remove([v.index])
    print("NUB weights set")
def sleepy_front():
    """drooping, he faces the viewer: no body turn, no sideways glance, nub at rest, both arms hanging alike; runs once per file"""
    for a in bpy.data.actions:
        if a.name not in ("Pose_sleepy","State_Sleepy") or a.get("front"): continue
        C={(f.data_path,f.array_index):f for l in a.layers for st in l.strips for bag in st.channelbags for f in bag.fcurves}
        def flat(f,value=0.):
            for k in f.keyframe_points: k.co[1]=k.handle_left[1]=k.handle_right[1]=value
        for (path,i),f in C.items():
            if path in ('["look_x"]',) or (path=='pose.bones["Body"].rotation_euler' and i==1): flat(f)
            elif path.startswith('pose.bones["Tail'): flat(f,1. if path.endswith("scale") or ("quaternion" in path and i==0) else 0.)
            elif path.startswith('pose.bones["Arm_R'):
                g=C[(path.replace("Arm_R","Arm_L"),i)]; sign=-1 if (path.endswith("location") and i==0) or ("quaternion" in path and i>1) else 1
                for k,q in zip(f.keyframe_points,g.keyframe_points): k.co[1]=q.co[1]*sign; k.handle_left[1]=q.handle_left[1]*sign; k.handle_right[1]=q.handle_right[1]*sign
        a["front"]=1; print("FRONT",a.name)
