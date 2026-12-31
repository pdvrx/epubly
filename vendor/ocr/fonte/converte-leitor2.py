# converte-leitor2.py <modelo.onnx> <saida.bin> : tira do ONNX só os pesos, na ordem em que o leitor2.cpp os usa.
# Cada bloco: tipo (1 = meia precisão, 0 = float), quantidade, dados (completados até múltiplo de 4 bytes).
import sys,struct
import onnx,numpy as np
from onnx import numpy_helper as nh
g=onnx.load(sys.argv[1]).graph;W={i.name:nh.to_array(i) for i in g.initializer};al={}
for n in g.node:
    if n.op_type in('Cast','Identity') and n.input[0] in W: W[n.output[0]]=W[n.input[0]]
    elif n.op_type in('Cast','Identity'): al[n.output[0]]=n.input[0]
def raiz(x):
    while x in al:x=al[x]
    return x
usa={}
for n in g.node:
    if n.op_type in('Cast','Identity'):continue
    for x in n.input:usa.setdefault(raiz(x),[]).append(n)
def soma(n):   # o Add de viés logo depois
    s=usa[n.output[0]];assert len(s)==1,(n.output[0],[q.op_type for q in s]);a=s[0];
    if a.op_type=='BatchNormalization':return a
    assert a.op_type=='Add';b=[x for x in a.input if x in W];assert len(b)==1;return W[b[0]].reshape(-1)
out=[];desc=[]
def poe(a,nome):
    a=np.asarray(a);m=a.dtype==np.float16;a=a.astype('<f2' if m else '<f4');d=a.tobytes();out.append(struct.pack('<II',1 if m else 0,a.size)+d+b'\0'*(-len(d)%4));desc.append((nome,a.shape,str(a.dtype)))
for n in g.node:
    if n.op_type=='Conv':
        w=W[n.input[1]];b=soma(n)
        if not isinstance(b,np.ndarray):   # normalização embutida nos pesos
            e=[x.f for x in b.attribute if x.name=='epsilon'][0];s,bb,m,v=[W[x].astype(np.float64) for x in b.input[1:]];k=s/np.sqrt(v+e);w=(w.astype(np.float64)*k[:,None,None,None]).astype(np.float32);b=(bb-m*k).astype(np.float32)
        poe(w,'conv');poe(b,'vies')
    elif n.op_type=='MatMul' and n.input[1] in W: poe(W[n.input[1]],'mat');poe(soma(n),'vies')
    elif n.op_type=='Mul' and [x for x in n.input if x in W and W[x].size==120]:   # LayerNorm
        poe(W[[x for x in n.input if x in W][0]],'ln');poe(soma(n),'vies')
open(sys.argv[2],'wb').write(b''.join(out))
if len(sys.argv)>3:
    for d in desc:print(*d)
print('blocos',len(out),'bytes',sum(map(len,out)))
