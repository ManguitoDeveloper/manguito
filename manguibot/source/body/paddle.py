def new_arms():
    import bmesh
    RG=[(.482,.014,.011),(.474,.036,.028),(.452,.055,.041),(.415,.064,.047),(.365,.067,.050),(.315,.068,.051),(.268,.072,.052),(.228,.070,.051),(.190,.066,.049),(.158,.058,.045),(.134,.044,.035),(.120,.024,.019),(.114,.009,.007)]
    W=Vector((TH[0],TH[1],0)); T=Vector((-W.y,W.x,0))
    def ctr(z):
        for a,b in zip(JO,JO[1:]):
            if z>=b[2] or b is JO[-1]: t=(z-b[2])/(a[2]-b[2]); return Vector((b[0]+(a[0]-b[0])*t,-.010,z))
    V=[];F=[]
    for z,w,t in RG:
        for k in range(8): a=math.radians((34,74,114,154,206,246,286,326)[k]); V.append(ctr(z)+W*(w*1.10*math.cos(a))+T*(t*1.10*math.sin(a)))
    n=len(RG); ti=7
    for i in range(n-1):
        for k in range(8):
            f=(8*i+k,8*i+(k+1)%8,8*(i+1)+(k+1)%8,8*(i+1)+k)
            if i in (ti,ti+1) and k==7: continue
            else: F.append(f)
    for o in (0,8*(n-1)): F+=[(o,o+1,o+2,o+3),(o,o+3,o+4,o+7),(o+4,o+5,o+6,o+7)]
    a,b_,c=8*ti,8*(ti+1),8*(ti+2); prev=[a+7,a,b_,c,c+7,b_+7]   # wide base: two faces tall
    UV=((-.75,1),(.75,1),(1.1,0),(.75,-1),(-.75,-1),(-1.1,0)); O=W*.89+Vector((0,0,.45))
    for w,z,h,ht in ((.071,.172,.025,.029),(.083,.151,.023,.026),(.090,.134,.013,.015)):
        cur=[]
        for u,v in UV: cur.append(len(V)); V.append(ctr(z)+W*w+O*(h*v)+T*(ht*u))
        for q in range(6): e=(q+1)%6; F.append((prev[q],prev[e],cur[e],cur[q]))
        prev=cur
    F+=[(prev[0],prev[1],prev[2],prev[5]),(prev[5],prev[2],prev[3],prev[4])]
    ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(max((x-a)/(b-a),0),1))
    for s,sx in (("L",1),("R",-1)):
        o=bpy.data.objects[f"Mascot_Arm_{s}"]; me=o.data; I=o.matrix_world.inverted()
        me.clear_geometry(); me.from_pydata([I@Vector((p.x*sx,p.y,p.z)) for p in V],[],F); me.update()
        b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); print("ARM",s,"open",sum(len(e.link_faces)!=2 for e in b.edges),"quads only",all(len(f.verts)==4 for f in b.faces),"verts",len(b.verts)); b.to_mesh(me); b.free()
        for p in me.polygons: p.use_smooth=True
        a=me.attributes.new("rest_pos","FLOAT_VECTOR","POINT")
        for i,p in enumerate(V): a.data[i].vector=(p.x*sx*.5,p.y,.33+(p.z-.33)*.4)
def arm_weights():
    ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(max((x-a)/(b-a),0),1))
    for s in "LR":
        o=bpy.data.objects[f"Mascot_Arm_{s}"]; NM=[f"Arm_{s}{g}" for g in SEG]+[f"Fingers_{s}",f"Thumb_{s}"]
        for g in list(o.vertex_groups): g.remove(range(len(o.data.vertices)))
        for v in o.data.vertices:
            z=(o.matrix_world@v.co).z; m=len(SEG); c=[1-ss(JO[k][2]-.068,JO[k][2]+.068,z) for k in range(1,m)]+[0]; w=[]; acc=1.
            for k in range(m): w.append(acc*(1-c[k])); acc*=c[k]
            f=1-ss(.125,.185,z); w=w[:-1]+[w[-1]*(1-f),w[-1]*f,0]
            if v.index>=104: w=[0]*(m-1)+([.5,0,.5] if v.index<110 else [0,0,1])
            big=sorted(w)[-4]; w=[q if q>=big else 0 for q in w]; tot=sum(w); w=[q/tot for q in w]
            for nm,q in zip(NM,w):
                if q>1e-3: o.vertex_groups[nm].add([v.index],q,"REPLACE")
