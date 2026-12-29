def new_hands():
    ref=None
    for s,sx in (("L",1),("R",-1)):
        o=bpy.data.objects[f"Mascot_Arm_{s}"]; me=o.data; W=o.matrix_world.copy(); I=W.inverted()
        if len(me.vertices)!=131: raise SystemExit("arm already changed")
        c=[W@v.co for v in me.vertices]; c=[Vector((p.x*sx,p.y,p.z)) for p in c]
        if ref: print("MIRROR max diff",round(max((a-b).length for a,b in zip(c,ref)),4))
        ref=c; F=[tuple(p.vertices) for p in me.polygons if max(p.vertices)<123]; c=c[:123]
        F=[f for f in F if set(f)!={85,86,89,88}]
        for st,(z,cx,hx,hy) in zip((96,105,114),((.186,.480,.043,.071),(.150,.479,.045,.068),(.112,.473,.030,.044))):
            for r in range(3):
                for q in range(3):
                    u,v=(r-1),(q-1); k=.86 if u and v else 1.; c[st+3*r+q]=Vector((cx+hx*u*k,-.014+hy*v*k,z+.010*u*(st<114)))
        LP=[85,86,89,88,87,84]; U={84:(-.72,-.8),87:(.78,-.8),88:(1,0),89:(.78,.8),86:(-.72,.8),85:(-1,0)}; prev=LP; flip=False
        for cx,z,a,b in ((.411,.196,.023,.048),(.402,.174,.027,.043),(.397,.153,.018,.027)):
            cur=[]
            for i in LP: cur.append(len(c)); c.append(Vector((cx+a*U[i][0],-.016+b*U[i][1],z-.15*a*U[i][0])))
            for i in range(6): j=(i+1)%6; F.append((prev[i],prev[j],cur[j],cur[i]))
            prev=cur
        F+= [(prev[5],prev[0],prev[3],prev[4]),(prev[0],prev[1],prev[2],prev[3])]
        me.clear_geometry(); me.from_pydata([I@Vector((p.x*sx,p.y,p.z)) for p in c],[],F); me.update()
        import bmesh
        b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); print("HAND",s,"open edges",sum(len(e.link_faces)!=2 for e in b.edges),"volume",round(b.calc_volume(signed=True),5)); b.to_mesh(me); b.free()
        for p in me.polygons: p.use_smooth=True
def hand_weights():
    for s in "LR":
        o=bpy.data.objects[f"Mascot_Arm_{s}"]; G={n:o.vertex_groups[n] for n in (f"Arm_{s}_Fore",f"Arm_{s}_Hand",f"Fingers_{s}",f"Thumb_{s}")}; al=range(len(o.data.vertices))
        def setw(i,**w):
            for g in o.vertex_groups: g.remove([i])
            for k,q in w.items():
                if q>0: [g for n,g in G.items() if k in n][0].add([i],q,"REPLACE")
        for i in range(84,96): setw(i,Fore=.2,Hand=.8) if i>90 or i==90 else setw(i,Fore=.15,Hand=.60,Thumb=.25)
        for st,f in ((96,.35),(105,.85),(114,1.)):
            for i in range(st,st+9): setw(i,Hand=1-f,Fingers=f)
        for i in range(123,len(al)): setw(i,Hand=.35 if i<129 else 0,Thumb=.65 if i<129 else 1.)
        a=o.data.attributes.get("rest_pos") or o.data.attributes.new("rest_pos","FLOAT_VECTOR","POINT")
        for v in o.data.vertices: p=o.matrix_world@v.co; a.data[v.index].vector=(p.x*.5,p.y,.33+(p.z-.33)*.4)
def new_leaf():
    o=bpy.data.objects["Mascot_Leaf"]; W=o.matrix_world.copy(); I=W.inverted(); B=Vector((-.022,.022,1.054)); A=Vector((-.207,0,.198)).normalized(); N=Vector((A.z,0,-A.x))
    for v in o.data.vertices:
        d=W@v.co-B; v.co=I@(B+A*(d.dot(A)*1.06)+N*(d.dot(N)*.76)+Vector((0,d.y*.5,0)))
    o.data.update()
def thick_arms(k=1.24):
    for s,sx in (("L",1),("R",-1)):
        o=bpy.data.objects[f"Mascot_Arm_{s}"]; me=o.data
        if me.get("thick"): continue
        W=o.matrix_world.copy(); I=W.inverted()
        for v in me.vertices:
            p=W@v.co; x=p.x*sx; z=p.z; q=k if v.index<84 else (1+k)/2 if v.index<96 else 1.05
            for a,b in zip(JO,JO[1:]):
                if z>=b[2] or b is JO[-1]: t=max(0,min(1,(z-b[2])/(a[2]-b[2]))); cx=b[0]+(a[0]-b[0])*t; break
            v.co=I@Vector(((cx+(x-cx)*q)*sx,-.012+(p.y+.012)*(1+(q-1)*.7),z))
        me["thick"]=k; me.update()
