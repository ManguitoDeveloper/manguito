from core import *
import pickle,gzip
name=sys.argv[1];os.makedirs(f'{WORK}/page',exist_ok=True);v=pickle.load(open(f'{WORK}/art/{name}.pkl','rb'));p=pickle.load(open(f'{WORK}/parts/{name}.pkl','rb'));K=v['k'];M=v['M'];R=M[:3,:3];T=M[:3,3]*K;up=R@np.array([0,0,1.]);fwd=R@np.array([0,-1.,0]);bot=name in('rock','bookend')
lin=lambda h:np.array([(lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(1,3,5)])
looks={}
for q in v['parts']: looks.setdefault(q['name'],q)
bl=looks['body']['p']@up*K;lo,hi=bl.min(),bl.max();cen=looks['body']['p'].mean(0)*K;out=[];blob=b''
def put(n,group,P_,I_,col,rough,off,ramp=None,own=False,extra=None,glow=False):
    global blob
    if len(I_)>9000:
        try: P_,I_=arr(man(P_,I_).simplify({'screen':.012,'base':.012,'body':.015,'neck':.015,'plate':.02,'dots':.012,'letters':.02}.get(n,.045)))
        except AssertionError: pass
    P_=np.asarray(P_,float);I_=np.asarray(I_);c=None
    if ramp:
        h=P_@up;t=(h-(h.min() if own else lo))/((np.ptp(h) if own else hi-lo) or 1);x=[s[0] for s in ramp];cs=np.array([lin(s[1]) for s in ramp]);c=np.stack([np.interp(t,x,cs[:,k]) for k in range(3)],1)
    mn=P_.min(0);sc=np.ptp(P_,axis=0).max()/65535;q=np.round((P_-mn)/sc).astype(np.uint16);e=dict(n=n,g=group,col=col,rough=rough,off=[round(float(x),2) for x in off],min=mn.tolist(),sc=sc,nv=len(P_),nf=len(I_),at=len(blob),paint=c is not None,x=extra,glow=glow)
    blob+=q.tobytes();blob+=b'\0'*(-len(blob)%4);blob+=I_.astype(np.uint32).tobytes()
    if c is not None: blob+=(np.clip(c,0,1)*65535).astype(np.uint16).tobytes();blob+=b'\0'*(-len(blob)%4)
    out.append(e)
pp=p['parts'];f=K/105;ram=looks['body']['ramp'];z=np.array([0,0,1.]);root=lambda n:(lambda d:d/np.linalg.norm(d))((lambda q:q[np.argsort(np.linalg.norm(q-cen,axis=1))[:200]].mean(0)-cen)(pp[n][0]))
put('body','body',*pp['body'],ram[2][1],.36,[0,0,0],ram)
put('magnets','magnets',*(lambda m:arr(m))(sum([m3.Manifold.cylinder(3,3,3,40).transform(np.c_[trimesh.geometry.align_vectors([0,0,1],fwd)[:3,:3],(R@np.array([x*K,v['back']*K,zz*K])+T-fwd*3.05)].tolist()) for x,zz in v['mag']],m3.Manifold())),'#c9ced6',.2,fwd*26*f)
for s in 'lr':
    d=root('arm-'+s);d=d-0*z;put('arm-'+s,'arms',*pp['arm-'+s],'#f57a0a' if bot else '#55aa2a',.36,d*46*f+(R@np.array([1 if s=='l' else -1,0,0]))*8*f,[(0,'#ee6707'),(1,'#fb8a0a')] if bot else [(0,'#2f8a17'),(1,'#79c93f')],True)
LF=[(0,'#3f9a1b'),(1,'#8fdc3c')]
put('stem','stem',*pp['stem'],'#3f8a17',.4,up*(38 if bot else 78)*f,LF,True)
for n in pp:
    if n.startswith('leaf'):
        d=(pp[n][0].mean(0)-pp['stem'][0].mean(0));d=d-(d@up)*up;put(n,'leaf',*pp[n],'#7CCB30',.4,up*(52 if bot else 92)*f+d/np.linalg.norm(d)*22*f,LF,True)
far=1.18
put('screen','front',*pp['screen'],'#08090e',.05,fwd*140*far*f);put('dots','dots',*pp['dots'],'#eaf3ff',.35,fwd*100*far*f,glow=True);put('screen-back','back',*pp['screen-back'],'#2a2d38',.55,fwd*66*far*f)
MW=lambda q:(q*K)@R.T+T
for k,(a,b_) in v['extra'].items(): put('screen','front',MW(a[0]),a[1],'#08090e',.05,fwd*140*far*f,extra=k);put('dots','dots',MW(b_[0]),b_[1],'#eaf3ff',.35,fwd*100*far*f,extra=k,glow=True)
J=p['light'];Q=trimesh.geometry.align_vectors([0,0,1],fwd)[:3,:3];at=lambda m,c,R_:m.transform(np.c_[R_,np.asarray(c)].tolist());lr,lh=(2.5,7.5) if bot else (1.5,4.5);one=m3.Manifold.cylinder(1,lr+.4,lr+.4,32)+m3.Manifold.cylinder(lh-lr,lr,lr,32)+m3.Manifold.sphere(lr,32).translate([0,0,lh-lr])
put('led','light',*arr(at(one,J['leds'][0]-fwd*(lh-3.4),Q)+at(one,J['leds'][1]-fwd*(lh-3.4),Q)),'#fff7d6',.1,fwd*44*far*f)
W=np.array(J['wire']);TERM=np.asarray(J['holder'])+([-4,14.6,.4] if name=='bookend' else [-12,12.9,.4]);high=R@np.array([0,0,1.]);side=R@np.array([1.,0,0]);A0=W[0]
for s,c in((-1,'#d8261c'),(1,'#22242c')):
    leg=m3.Manifold()
    for q in J['leds']:
        a_=np.asarray(q)-fwd*(lh-3.8)+high*s*.6;b_=A0-fwd*.3+side*s*.75+high*s*.3;leg=leg+at(m3.Manifold.cylinder(float(np.linalg.norm(b_-a_)),.42,.42,14),a_,trimesh.geometry.align_vectors([0,0,1],(b_-a_)/np.linalg.norm(b_-a_))[:3,:3])
    put('leg','light',*arr(leg),c,.5,fwd*44*far*f)
if name=='bookend': cable=dict(body=[A0,W[2]],term=TERM)
else:
    ln=np.array(v['line'])*K;ln=np.r_[[[ln[0][0],ln[0][1],J['neck']]],ln[ln[:,2]>J['neck']+.05]];tip=ln[-2]-(ln[-1]-ln[-2])*.4;nk=np.r_[[tip],ln[::-1][2:]];from_=__import__('scipy.spatial',fromlist=['cKDTree']).cKDTree(trimesh.sample.sample_surface(trimesh.Trimesh(*pp['body'],process=False),400000,seed=1)[0]);dist=from_.query(nk)[0];inb=np.where(dist<(.034 if bot else .0375)*K+1.2)[0];cut=inb[np.where(np.diff(np.r_[inb,999])>1)[0][0]];cable=dict(body=[A0,tip,nk[cut]],neck=nk,term=TERM,top=float(pp['base'][0][:,2].max()),chute=J['chute'])
cable={k_:np.round(np.asarray(x_,float),3).tolist() for k_,x_ in cable.items()}|dict(fwd=fwd.tolist(),f=f,plug=np.asarray(J['button'][0]).tolist(),push=np.asarray(J['button'][1]).tolist(),box=(TERM+[5.5,0,0]).tolist());print(name,'socket',cable['body'])
z=np.array([0,0,1.]);h=J['holder'];hold=m3.Manifold.cube([34,24,6.2],True)-m3.Manifold.cylinder(3,10.4,10.4,64).translate([-3,0,1.2]);cell=m3.Manifold.cylinder(3.2,10,10,64).translate([-3,0,-.6]);hb=[('holder',hold,'#30333f',.5),('battery',cell,'#cfd4db',.18)]
bp,bn=J['button'];B=trimesh.geometry.align_vectors([0,0,1],bn)[:3,:3];book=name=='bookend';od=np.zeros(3) if book else -z*66*f
for n,m,c,r in hb: put(n,'battery',*arr(at(m,h,np.eye(3))),c,r,od-z*(54 if book else 52*f))
ring_,tip_,seal_,nut_,rod_=switch(3.9 if book else 3.5)
for n,m,c,r in(('button',ring_+nut_+rod_,'#b9bec6',.25),('seal',seal_,'#17181f',.6),('push',tip_,'#d5d9df',.2)): put(n,'button',*arr(at(m,bp,B)),c,r,bn*30*f if book else od-z*26*f)
put('key','button',*pp['key'],ram[2][1] if book else '#17181f',.36 if book else .34,bn*62*f if book else od-z*26*f+bn*14*f,ram if book else None)
if not bot:
    for q in v['parts']:
        if q['group'] in('hat','belt','tool') and not q.get('hidden'):
            o={'hat':up*50*f,'belt':-up*52*f,'tool':(pp['tool'][0].mean(0)-pp['arm-r'][0].mean(0))}[q['group']]
            if q['group']=='tool': o=o/np.linalg.norm(o)*48*f+root('arm-r')*46*f
            P_,I_=q['p']*K,q['i']
            if q['group']=='hat':
                try:
                    cut=man(P_,I_)-man(*J['way'])
                    if cut.num_tri(): P_,I_=arr(cut)
                    else: continue
                except AssertionError: print(name,'hat piece left whole',q['name'],len(I_))
            put(q['name'],q['group'],P_,I_,q['col'],max(q['rough'],.3),o)
    big=max((q for q in v['parts'] if q['group']=='hat' and not q.get('hidden')),key=lambda q:np.prod(np.ptp(q['p'],axis=0)));seat=man(*J['seat']);put('seat','hat',*arr(seat^seat.translate([0,0,-2.0])),big['col'],.6,up*50*f)
if name=='bookend': put('lid','lid',*pp['lid'],'#2a2d38',.6,-z*84)
else:
    dn=-z*66*f;put('base','base',*pp['base'],'#17181f',.34,dn);put('lid','lid',*pp['lid'],'#2a2d38',.6,dn-z*74*f);s=np.radians(21);n_=np.array([0,-np.cos(s),np.sin(s)]);pl=looks['plate'],looks['letters'];put('plate','plate',pl[0]['p']*K,pl[0]['i'],'#d9a441',.24,dn+n_*40*f);put('letters','plate',pl[1]['p']*K,pl[1]['i'],'#17181f',.4,dn+n_*40*f);ax_=np.array(cable['body'][2])-cable['body'][1];ax_/=np.linalg.norm(ax_);put('neck','neck',*pp['neck'],'#17181f',.26,ax_*40*f)
open(f'{WORK}/page/{name}.json','w').write(json.dumps(dict(parts=out,cable=cable,k=K,cen=cen.tolist(),bin=base64.b64encode(gzip.compress(blob,9)).decode())));print(name,len(out),'parts',sum(e['nf'] for e in out),'triangles',round(len(blob)/1e6,1),'MB raw',round(len(gzip.compress(blob,6))/1e6,2),'MB packed')

print(name,'heavy',sorted([(e['nf'],e['n'],e['x']) for e in out],key=lambda a:-a[0])[:6])
