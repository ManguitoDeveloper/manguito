# needs moods.py (and what it needs) run first
WAVE_IN=[(.8,-.1,.5),(.6,-.1,.8),(.35,-.1,.95),(.12,-.1,1)]; WAVE_OUT=[(.92,-.1,.3),(.88,-.1,.5),(.85,-.1,.58),(.82,-.1,.6)]
CHEER=[(.8,-.1,.55),(.6,-.1,.8),(.45,-.1,.9),(.35,-.1,.95)]
LIMP=dict(dirs=[(.3,-.15,-.95),(.15,-.2,-.97),(.02,-.2,-.98),(-.08,-.2,-.98)],off=att(84,.40,.05),scale=.95)
SHRUG=dict(dirs=[(.95,-.1,-.25),(.95,-.15,-.05),(.9,-.2,.2),(.8,-.25,.45)],off=att(88,.385,.075),thumb=INW,scale=.98)
def wave():
    P=cap("Pose_neutral"); begin("State_Wave"); L=LOW
    put(1,P,lag=False); put(5,P,nod=4,roll=3,up=-.025,sq=.95,armL=L,armR=L); put(9,P,roll=-2,up=.05,sq=1.05,armL=L,armR=MID,h=(0,4)); put(13,P,roll=-6,up=.03,sq=1.02,armL=L,armR=up(WAVE_IN,.40),h=(-5,8))
    for i,f in enumerate((18,23,28,33)): o=i%2==0; put(f,P,roll=-7 if o else -4.5,up=.0 if o else .014,sq=.99 if o else 1.012,armL=L,armR=up(WAVE_OUT if o else WAVE_IN,.39),h=(-5,8),leaf=(5 if o else -5,0))
    put(39,P,roll=-1,armL=L,armR=MID); put(44,P,nod=2,roll=1,up=-.012,sq=.97,armL=L,armR=L); put(50,P); put(56,P,lag=False)
    kf("face_smile",(1,0),(7,0),(11,1.1),(14,1),(38,1),(43,0),(56,0)); kf("face_blink",(1,0),(4,0),(6,1),(7,1),(10,0),(38,0),(41,1),(43,0),(56,0)); kf("look_y",(1,0),(5,-.2),(13,.35),(36,.3),(44,0),(56,0))
def love():
    P=cap("Pose_loading"); begin("State_Love")
    put(1,P,0,lag=False); put(6,P,0,nod=4,up=-.03,sq=.93); put(10,P,.3,up=.07,sq=1.07,armL=MID,armR=MID); put(16,P,1,nod=-3,up=.0,sq=.97)
    for i in range(5): put(24+i*11,P,1,roll=6 if i%2==0 else -6,nod=-4,up=.004,sq=.99,leaf=(10 if i%2==0 else -10,4)); 
    put(76,P,.3,up=.012,armL=MID,armR=MID); put(81,P,0,nod=2,up=-.014,sq=.965,armL=LOW,armR=LOW); put(88,P,0); put(94,P,0,lag=False)
    kf("face_blink",(1,0),(4,0),(7,1),(8,1),(11,0),(72,0),(75,1),(77,1),(80,0),(94,0)); kf("face_love",(1,0),(7,0),(10,1),(75,1),(78,0),(94,0)); kf("look_y",(1,0),(16,.2),(72,.2),(80,0),(94,0))
def dizzy():
    P=cap("Pose_neutral"); begin("State_Dizzy"); put(1,P,lag=False); put(5,P,nod=4,up=-.02,sq=.95,armL=LOW,armR=LOW)
    for i in range(11):
        a=i*math.pi/2; k=1-.055*i; put(11+i*7,P,roll=13*k*math.sin(a),nod=8*k*math.cos(a),yaw=9*k*math.sin(a+.8),side=-.045*k*math.sin(a),up=.012*math.cos(2*a),armL=SHRUG,armR=SHRUG,arms=12*k*math.sin(a+.6),leaf=(22*k*math.sin(a),0))
    put(88,P,nod=2,up=-.012,sq=.97,armL=LOW,armR=LOW); put(93,P,yaw=9,sq=1.01); put(96,P,yaw=-9); put(99,P,yaw=6); put(102,P,yaw=-3); put(108,P,lag=False)
    kf("face_blink",(1,0),(4,0),(7,1),(8,1),(11,0),(84,0),(87,1),(89,1),(92,0),(108,0)); kf("face_dizzy",(1,0),(7,0),(10,1),(87,1),(90,0),(108,0))
def excited():
    P=cap("Pose_neutral"); begin("State_Excited"); put(1,P,lag=False); put(6,P,nod=6,up=-.035,sq=.9,armL=LOW,armR=LOW); f=6
    for i in range(5):
        s=1 if i%2 else -1; put(f+3,P,up=.07,sq=1.06,roll=2*s,armL=MID if i==0 else SHRUG,armR=MID if i==0 else SHRUG); put(f+6,P,nod=-6,up=.15,sq=1.05,roll=5*s,armL=up(CHEER,.44),armR=up(CHEER,.44),h=(-6,8),leaf=(-8,8)); put(f+11,P,nod=3,up=-.025,sq=.92,roll=2*s,armL=up(WAVE_OUT,.38),armR=up(WAVE_OUT,.38),h=(-6,8),leaf=(8,-4)); f+=11
    put(67,P,up=.01,armL=MID,armR=MID); put(72,P,nod=2,up=-.014,sq=.965,armL=LOW,armR=LOW); put(79,P); put(84,P,lag=False)
    kf("face_blink",(1,0),(4,0),(7,1),(8,1),(11,0),(63,0),(66,1),(68,1),(71,0),(84,0)); kf("face_excited",(1,0),(7,0),(10,1),(66,1),(69,0),(84,0))
def success():
    P=cap("Pose_neutral"); begin("State_Success"); put(1,P,lag=False); put(7,P,nod=9,up=-.04,sq=.88,armL=LOW,armR=LOW); put(10,P,up=.08,sq=1.08,armL=LOW,armR=MID)
    put(13,P,nod=-7,roll=-6,up=.19,sq=1.08,armL=SHRUG,armR=up(CHEER,.45),h=(8,10)); put(19,P,nod=4,roll=-5,up=-.03,sq=.91,armL=LOW,armR=up(CHEER,.39),h=(8,10)); put(25,P,roll=-5,sq=1.02,armL=LOW,armR=up(CHEER,.40),h=(8,10))
    for f,n in ((31,6),(36,-3),(41,6),(47,-1)): put(f,P,nod=n,roll=-4,sq=.985 if n>0 else 1.01,armL=LOW,armR=up(CHEER,.40),h=(8,10))
    put(55,P,armL=LOW,armR=MID); put(60,P,nod=2,up=-.014,sq=.965,armL=LOW,armR=LOW); put(67,P); put(72,P,lag=False)
    kf("face_blink",(1,0),(4,0),(8,1),(9,1),(12,0),(51,0),(54,1),(56,1),(59,0),(72,0)); kf("face_success",(1,0),(8,0),(11,1),(54,1),(57,0),(72,0))
def alert():
    P=cap("Pose_angry"); begin("State_Alert"); put(1,P,0,lag=False); put(4,P,0,nod=4,up=-.03,sq=.9,armL=LOW,armR=LOW); put(8,P,.8,nod=-5,up=.13,sq=1.11,arms=22); put(13,P,1,nod=-3,up=-.005,sq=.97,arms=14)
    for i in range(6): put(17+i*3,P,1,nod=-4,roll=2.2 if i%2 else -2.2,up=.01,sq=1.02,arms=14,lag=False)
    put(38,P,1,nod=-4,sq=1.01,arms=12); put(50,P,1,nod=-3,arms=10); put(56,P,.4,up=.01,armL=LOW,armR=LOW); put(61,P,0,nod=2,up=-.014,sq=.965,armL=LOW,armR=LOW); put(68,P,0); put(73,P,0,lag=False)
    kf("face_blink",(1,0),(3,0),(5,1),(6,1),(8,0),(52,0),(55,1),(57,1),(60,0),(73,0)); kf("face_alert",(1,0),(5,0),(8,1),(55,1),(58,0),(73,0))
def sad():
    P=cap("Pose_neutral"); begin("State_Sad"); D=dict(armL=LIMP,armR=LIMP,leaf=(-46,14),stem=14)
    put(1,P,lag=False); put(9,P,nod=-3,up=.015,sq=1.03); put(26,P,nod=9,roll=-3,up=-.035,sq=.94,**D)
    kf("face_blink",(1,0),(9,0),(14,1),(17,1),(24,.1)); kf("face_sad",(1,0),(12,0),(18,1)); kf("look_y",(1,0),(26,-.7)); kf("look_x",(1,0),(26,-.2))
    b=dict(roll=-3,**D); cycle(P,34,110,[(0,dict(nod=7,up=-.028,sq=.96,**b)),(24,dict(nod=3,up=-.008,sq=1.02,**b)),(34,dict(nod=4,up=-.01,sq=1.015,**b)),(52,dict(nod=10,up=-.045,sq=.93,**b)),(80,dict(nod=7.5,up=-.03,sq=.955,**b))],
        {"face_blink":[(0,.1),(20,.1),(24,.9),(30,.1),(46,.1),(54,.55),(84,.1)],"look_x":[(0,-.2),(60,-.2),(70,.4),(92,.4),(104,-.2)],"look_y":[(0,-.7),(24,-.2),(52,-.9),(90,-.7)]})
def thinking():
    P=cap("Pose_curious"); begin("State_Thinking"); put(1,P,0,lag=False); put(6,P,0,nod=3,up=-.02,sq=.96); put(11,P,.45,up=.03,sq=1.03,armR=MID); put(17,P,1,nod=-3,sq=.985); 
    kf("face_blink",(1,0),(6,0),(9,1),(10,1),(13,0)); kf("face_focused",(1,0),(9,0),(13,1)); kf("look_x",(1,0),(10,0),(20,.7)); kf("look_y",(1,0),(10,0),(20,.8))
    cycle(P,26,110,[(0,dict(nod=-4,roll=-2)),(10,dict(nod=-4,roll=-2,tap=-10)),(14,dict(nod=-4,roll=-2,tap=5)),(18,dict(nod=-4,roll=-2,tap=-10)),(22,dict(nod=-4,roll=-2)),(44,dict(nod=-4,roll=-3,sq=1.012)),(58,dict(nod=-3,roll=-13,yaw=4,up=.004)),(68,dict(nod=-3,roll=-13,yaw=4,tap=-10)),(72,dict(nod=-3,roll=-13,yaw=4,tap=5)),(96,dict(nod=-3,roll=-12,yaw=4,sq=1.012))],
        {"look_x":[(0,.7),(46,.7),(54,-.7),(98,-.7),(108,.7)],"look_y":[(0,.8),(46,.8),(50,.4),(56,.85),(100,.85),(104,.5)],"face_blink":[(0,0),(46,0),(50,1),(54,0),(98,0),(102,1),(106,0)]})
def giggle():
    P=cap("Pose_loading"); begin("State_Giggle"); put(1,P,0,lag=False); put(4,P,0,nod=5,up=-.03,sq=.92,armL=LOW,armR=LOW); put(8,P,.4,up=.035,sq=1.04,armL=MID,armR=MID); put(13,P,1,nod=5,up=-.012,sq=.96)
    for i in range(9): u=i%2==0; put(16+i*3,P,1,nod=4 if i<5 else -3,roll=(3 if i<5 else -4),up=.016 if u else -.012,sq=1.025 if u else .965,lag=False)
    put(47,P,.4,armL=MID,armR=MID); put(52,P,0,nod=2,up=-.012,sq=.97,armL=LOW,armR=LOW); put(58,P,0); put(63,P,0,lag=False)
    kf("face_blink",(1,0),(3,0),(5,1),(6,1),(9,0),(43,0),(46,1),(47,1),(50,0),(63,0)); kf("face_happy",(1,0),(5,0),(9,1.1),(12,1),(46,1),(48,0),(63,0)); kf("look_y",(1,0),(14,-.2),(30,-.1),(34,.4),(44,.3),(52,0),(63,0))
def dance():
    P=cap("Pose_neutral"); begin("State_Dance"); put(1,P,lag=False); put(6,P,nod=5,up=-.03,sq=.93,armL=LOW,armR=LOW); put(11,P,up=.05,sq=1.05,armL=MID,armR=MID)
    kf("face_blink",(1,0),(4,0),(7,1),(8,1),(11,0)); kf("face_happy",(1,0),(7,0),(11,1)); kf("look_y",(1,0),(12,.2)); kf("look_x",(1,0),(12,0))
    A,B=up(CHEER,.42),SHRUG; rows=[]
    for i in range(4):
        s=1 if i%2 else -1; l,q=(A,B) if s>0 else (B,A); tw=0 if i<2 else 14*s
        rows+=[(i*12,dict(roll=7*s,yaw=tw,side=-.05*s,nod=4,up=-.022,sq=.945,armL=l,armR=q,h=(-4,5),leaf=(10*s,0))),(i*12+6,dict(roll=3*s,yaw=tw*.4,side=-.02*s,nod=-2,up=.05,sq=1.045,armL=MID,armR=MID,h=(-4,5),leaf=(-6*s,3)))]
    cycle(P,17,48,rows,{"look_x":[(0,-.4),(12,.4),(24,-.4),(36,.4)],"face_happy":[(0,1)]})
