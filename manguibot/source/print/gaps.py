from core import *
import pickle
n=sys.argv[1];d=pickle.load(open(f'{WORK}/parts/{n}.pkl','rb'))['parts'];m={k:man(*v) for k,v in d.items()};K=list(m);out=[]
bb={k:np.array(m[k].bounding_box()) for k in K}
for i,a in enumerate(K):
    for b in K[i+1:]:
        if (bb[a][:3]>bb[b][3:]+1).any() or (bb[b][:3]>bb[a][3:]+1).any(): continue
        g=m[a].min_gap(m[b],1.0)
        if g<.99: out.append((round(g,2),a,b,round((m[a]^m[b]).volume(),2)))
print(n,' '.join(f'{a}/{b} {g}'+(f' OVERLAP {v}' if v>0 else '') for g,a,b,v in sorted(out)))
