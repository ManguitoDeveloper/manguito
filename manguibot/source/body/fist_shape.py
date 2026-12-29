"""Two shapes for the right hand: Curl rolls the fingers into a ball, Tuck lays the thumb across them. Driven by rig["hand_curl"] and rig["hand_tuck"]."""
import bpy, math
from mathutils import Vector as V, Matrix
FIST_BALL=[(64,(-.010,-.001,-.196),.056,.060),(72,(.0,-.001,-.228),.078,.083),(80,(.006,-.001,-.274),.080,.084),(88,(.010,-.001,-.313),.056,.058),(96,(.011,-.001,-.324),.018,.019)]
FIST_THUMB=[(104,(.044,-.066,-.222),.5,1.1),(110,(.086,-.044,-.246),1.,1.35),(116,(.095,.012,-.256),1.,1.4)]
ALONG=V((.06,1,-.14)).normalized()
def fist_shape():
    o=bpy.data.objects["Mascot_Arm_R"]; me=o.data
    if me.shape_keys: o.shape_key_clear()
    o.shape_key_add(name="Basis",from_mix=False); curl=o.shape_key_add(name="Curl",from_mix=False); tuck=o.shape_key_add(name="Tuck",from_mix=False)
    co=[v.co.copy() for v in me.vertices]
    mid=lambda a,n: sum((co[i] for i in range(a,a+n)),V())/n
    for a,c,rx,ry in FIST_BALL:
        m=mid(a,8)
        for i in range(a,a+8):
            d=co[i]-m; w=math.atan2(d.y,d.x); curl.data[i].co=V(c)+V((rx*math.cos(w),ry*math.sin(w),d.z*.5))
    axis=(mid(116,6)-mid(104,6)).normalized(); turn=axis.rotation_difference(ALONG)
    for a,c,k,s in FIST_THUMB:
        m=mid(a,6); q=turn.copy() if k==1 else V((0,0,1)).rotation_difference(V((0,0,1))).slerp(turn,k)
        for i in range(a,a+6): tuck.data[i].co=V(c)+q@((co[i]-m)*s)
    for key,prop in ((curl,"hand_curl"),(tuck,"hand_tuck")):
        rig[prop]=0.; key.slider_max=1.; d=key.driver_add("value").driver; d.type="SCRIPTED"; v=d.variables.new(); v.name="k"; v.targets[0].id=rig; v.targets[0].data_path=f'["{prop}"]'; d.expression="k"
    o.active_shape_key_index=0; o.data.update_tag()
