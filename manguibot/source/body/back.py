def mango_tip(A=.14,wx=.17,wz=.14,z0=.265):
    """pull the back of the body out into a soft point; runs once per file"""
    o=bpy.data.objects["Mascot_Hoodie_Shell"]
    if o.get("mango_tip"): print("TIP already there"); return
    I=o.matrix_world.inverted()
    for v in o.data.vertices:
        p=o.matrix_world@v.co
        if p.y<=.1: continue
        r=((p.x/wx)**2+((p.z-z0)/wz)**2); t=min((p.y-.1)/.25,1); t=t*t*(3-2*t)
        p.y+=A*t/(1+r)**1.5; v.co=I@p
    o["mango_tip"]=A; o.data.update(); print("TIP back-most",round(max((o.matrix_world@v.co).y for v in o.data.vertices),3))
def tip_weights():
    """whole lower back follows the tip bones softly, not just the very end"""
    o=bpy.data.objects["Mascot_Hoodie_Shell"]; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(max((x-a)/(b-a),0),1))
    print("TIP groups",[g.name for g in o.vertex_groups]); G={n:(o.vertex_groups.get(n) or o.vertex_groups.new(name=n)) for n in ("Tail","Tail_Tip")}; ids={g.index for g in G.values()}
    bones={b.name for b in bpy.data.objects["Mascot_Rig"].data.bones}
    for v in o.data.vertices:
        p=o.matrix_world@v.co; w=ss(-.05,.52,p.y)*math.exp(-max(p.z-.27,0)**2/.07); e=w*.5*ss(.46,.64,p.y)
        R=[(g.group,g.weight) for g in v.groups if g.group not in ids and o.vertex_groups[g.group].name in bones]; t=sum(q for _,q in R)
        if t<1e-6: R=[(o.vertex_groups["Body"].index,1.)]; t=1.
        for i,q in R: o.vertex_groups[i].add([v.index],q/t*(1-w),"REPLACE")
        for n,q in (("Tail",w-e),("Tail_Tip",e)): G[n].add([v.index],q,"REPLACE") if q>1e-3 else G[n].remove([v.index])
