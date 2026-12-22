# Luminosity's sounds, made from scratch (no samples). Each has its hit at a known time, to land with the animation.
import numpy as np, sys, os
from scipy.signal import fftconvolve, butter, sosfilt, stft, istft
from scipy.io import wavfile
SR=44100; rng=np.random.default_rng(29)
N=lambda s:int(SR*s)
def T(d):return np.arange(N(d))/SR
def st(x,pan=0.):
    a=(pan+1)*np.pi/4;return np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2
def put(buf,x,at,g=1.):
    i=N(at) if at>=0 else 0
    if x.ndim==1:x=st(x)
    n=min(len(x),len(buf)-i)
    if n>0:buf[i:i+n]+=x[:n]*g
def env(d,a=.003,k=5.,rel=.02):
    t=T(d);e=np.minimum(1,t/max(a,1e-4))*np.exp(-k*np.maximum(0,t-a)/d);r=N(rel);e[-r:]*=np.linspace(1,0,r);return e
def filt(x,lo=None,hi=None,o=2):
    if lo and hi:s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    elif lo:s=butter(o,lo,'high',fs=SR,output='sos')
    else:s=butter(o,hi,'low',fs=SR,output='sos')
    return sosfilt(s,x,axis=0)
def sweep(d,f,width=.8,wide=True):
    """noise through a band that moves: f is a list of (time 0..1, Hz)"""
    out=[]
    for _ in range(2 if wide else 1):
        x=rng.standard_normal(N(d)+2048);F,t,Z=stft(x,SR,nperseg=1024,noverlap=768)
        u=np.clip(t/d,0,1);c=np.exp(np.interp(u,[a for a,_ in f],[np.log(b) for _,b in f]))
        Z*=np.exp(-.5*(np.log2(np.maximum(F,20)[:,None]/c[None])/width)**2)
        y=istft(Z,SR,nperseg=1024,noverlap=768)[1][:N(d)];out.append(y/np.abs(y).max())
    return np.stack(out if wide else out*2,1)
def glide(d,f0,f1,k=5.,shape='sin'):
    t=T(d);f=f1+(f0-f1)*np.exp(-k*t/d);p=2*np.pi*np.cumsum(f)/SR
    return np.sin(p) if shape=='sin' else sum(np.sin(p*h)/h for h in range(1,7))
def sub(d,f0,f1,k=6.,drive=1.6,dec=4.):
    x=np.tanh(drive*glide(d,f0,f1,k*3)*env(d,.004,dec));return x
GLASS=[(1,1,1),(2.76,.55,.7),(5.40,.3,.45),(8.93,.16,.3)]
BLADE=[(1,.8,1),(1.483,.6,.85),(2.21,.7,.8),(2.93,.5,.6),(4.07,.45,.5),(5.61,.3,.35),(7.9,.2,.25)]
def ring(f,d,parts,k=5.,det=.0015):
    t=T(d);x=np.zeros((len(t),2))
    for r,a,l in parts:
        if f*r>15000:continue
        e=np.exp(-k*t/(d*l))*a
        for c,s in((0,-1),(1,1)):x[:,c]+=np.sin(2*np.pi*f*r*(1+s*det)*t+rng.uniform(0,6.28))*e
    x[:N(.002)]*=np.linspace(0,1,N(.002))[:,None];x[-N(.02):]*=np.linspace(1,0,N(.02))[:,None];return x
def choir(freqs,d,cut=2600):
    t=T(d);x=np.zeros((len(t),2))
    for f in freqs:
        for i in range(5):
            dt=(i-2)*.0028;p=2*np.pi*f*(1+dt)*t+.25*np.sin(2*np.pi*(4.6+i*.3)*t+i)+i*1.7
            s=sum(np.sin(p*h)/h**1.25 for h in range(1,8) if f*h<9000)
            x[:,0]+=s*(.5+.13*(i-2));x[:,1]+=s*(.5-.13*(i-2))
    return filt(x/len(freqs)/4,250,cut)
def air(x,d=1.2,mix=.25,damp=5200,pre=.012):
    t=T(d);ir=rng.standard_normal((len(t),2))*np.exp(-6.5*t/d)[:,None];ir=filt(filt(ir,hi=damp),lo=180);ir/=np.sqrt((ir**2).sum(0))
    w=np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],1);p=N(pre);w=np.vstack([np.zeros((p,2)),w[:-p]]);return x+w*mix*2.2
def finish(x,peak=.89,drive=1.25,fade=.35):
    x=filt(x,lo=28);x=x/np.abs(x).max();x=np.tanh(drive*x)/np.tanh(drive);n=N(fade);x[-n:]*=(np.linspace(1,0,n)**1.5)[:,None];return x/np.abs(x).max()*peak
def boom(buf,at,d,f0,f1,g):
    put(buf,sub(d,f0,f1),at,g*.62)
    y=np.tanh(5*glide(d,f0*2,f1*2,18)*env(d,.003,6));put(buf,filt(y,160,1400),at,g*.42)   # the part a phone can play
def crack(buf,at,g,c=3200):
    put(buf,sweep(.22,[(0,c*1.8),(1,c*.35)],1.2)*env(.22,.001,7)[:,None],at,g)
    put(buf,rng.standard_normal((N(.012),2))*env(.012,.0005,4,.003)[:,None],at,g*.6)

def brilliance(v):
    H=.60;L=2.7 if v=='A' else 2.0;b=np.zeros((N(L),2))
    r=H-.045;t=T(r)[:,None]/r                                # the charge, then a breath of silence
    put(b,sweep(r,[(0,350),(.6,1300),(1,5200)],.7)*t**2.2,0,.42)
    put(b,choir([587.3,880,1174.7],r)*t**1.6,0,.75)
    put(b,(glide(r,180,1174.7,-1.5)*T(r)**2/r**2),0,.10)
    for i in range(14):
        a=r*(1-(1-i/14)**1.8);put(b,ring(rng.choice([1760,2349,2637,3520]),.25,GLASS)*(.3+a),a,.13)
    lo=1. if v=='A' else .62
    crack(b,H,.95,3600);boom(b,H,1.7 if v=='A' else 1.0,125,41,.95*lo)
    put(b,filt(glide(.32,4200,170,4,'saw'),hi=6500)*env(.32,.001,5),H,.26)
    d=.75;e=np.minimum(1,T(d)/.01)*np.exp(-3.2*T(d)/d)*(1+.25*np.sin(2*np.pi*31*T(d)))   # the beam itself
    put(b,sweep(d,[(0,2600),(.3,1500),(1,700)],1.0)*e[:,None],H,.5)
    d=L-H-.05;put(b,choir([587.3,880,1174.7,1760],d,3600)*np.exp(-4.2*T(d)/d)[:,None],H+.02,.62 if v=='A' else .75)
    put(b,ring(1046.5,d,GLASS,5)*.8,H+.03,.13);return finish(air(b,1.6 if v=='A' else 1.0,.30)),H
def annihilate(v):
    H=.40;L=1.7 if v=='A' else 1.25;b=np.zeros((N(L),2));t=T(H)[:,None]/H
    put(b,sweep(H,[(0,500),(.7,1700),(1,4300)],.6)*t**2.4,0,.6)
    put(b,filt(glide(H,900,2600,-2),lo=300)*(T(H)/H)**3,0,.07)
    lo=1. if v=='A' else .6
    crack(b,H,.75,3000);boom(b,H,1.1 if v=='A' else .6,115,46,.95*lo)
    put(b,ring(612 if v=='A' else 784,1.0,BLADE,6.5),H,.24 if v=='A' else .3)
    put(b,ring(2489,.5,GLASS,6),H+.01,.1)
    for i in range(7):put(b,ring(rng.uniform(2500,5200),.16,GLASS,6)*rng.uniform(.4,1),H+.05+i*rng.uniform(.02,.045),.07)
    return finish(air(b,1.1 if v=='A' else .7,.24)),H
def witness(v):
    H=.57;L=2.3 if v=='A' else 1.7;b=np.zeros((N(L),2))
    for i,f in enumerate([1318.5,1975.5,2637,3951]):put(b,ring(f,.7,GLASS,4),i*.045,.13)
    d=H-.05;t=T(d)[:,None]/d;put(b,sweep(d,[(0,5200),(1,2300)],.6)*t**2.2,0,.35);put(b,choir([659.3,987.8],d)*t**2,0,.5)
    lo=1. if v=='A' else .6
    crack(b,.27,.32,5200)                                    # the flash
    for at,g,f in((H,1,700),(H+.07,.85,932)):                # a sword on each victim
        crack(b,at,.65*g,3300);put(b,ring(f if v=='A' else f*1.26,.9,BLADE,6.5),at,.2*g)
    boom(b,H,1.2 if v=='A' else .65,118,44,.9*lo)
    put(b,sweep(.45,[(0,5200),(.4,2600),(1,900)],.7)*env(.45,.03,4)[:,None],H+.02,.4)
    d=L-H-.1;put(b,choir([659.3,987.8,1318.5],d,3800)*np.exp(-4*T(d)/d)[:,None],H+.05,.42)
    put(b,sweep(d,[(0,3800),(1,1500)],.9)*np.exp(-5*T(d)/d)[:,None],H+.05,.1);return finish(air(b,1.5 if v=='A' else 1.0,.3)),H
def lightspeed(v):
    H=.30;L=1.15 if v=='A' else .85;b=np.zeros((N(L),2))
    put(b,filt(glide(.16,700,6200,-2.2,'saw'),lo=500,hi=9000)*env(.16,.002,3),0,.16)
    d=.36;s=sweep(d,[(0,5200),(.35,3000),(1,900)],.75)*(np.sin(np.pi*T(d)/d)**.8)[:,None];p=np.linspace(-.8,.8,len(s))
    s[:,0]*=np.cos((p+1)*np.pi/4)*1.4;s[:,1]*=np.sin((p+1)*np.pi/4)*1.4;put(b,s,.02,.75)
    lo=1. if v=='A' else .6
    boom(b,H-.02,.55 if v=='A' else .32,130,50,.8*lo);crack(b,H-.02,.28,2600)
    for i,f in enumerate([2637,3520,3951,5274]):put(b,ring(f,.45,GLASS,5),H+i*.035,.09)
    return finish(air(b,.8,.26)),H
def prism(v):
    H=.21;L=1.9 if v=='A' else 1.4;b=np.zeros((N(L),2))      # nine crystals, 45 ms apart, from H
    put(b,sweep(H+.4,[(0,1200),(.5,4200),(1,6500)],.6)*(np.sin(np.pi*T(H+.4)/(H+.4))**1.5)[:,None],0,.18)
    sc=[1046.5,1174.7,1318.5,1568,1760,2093,2349.3,2637,3136];k=.5 if v=='A' else 1
    for i,f in enumerate(sc):
        at=H+i*.045;x=ring(f*k*(1 if v=='B' else 1.5 if i%3==1 else 1),.85,GLASS,5.5);pan=(-.6,0,.6)[i%3]
        x=x*np.array([1-pan*.6,1+pan*.6]);put(b,x,at,.24);put(b,sweep(.05,[(0,7000),(1,4200)],.8)*env(.05,.0008,5,.01)[:,None],at,.24)
        if v=='A' or i%3==0:boom(b,at,.28,105+i*3,62,.2 if v=='A' else .16)
    at=H+.42;boom(b,at,.7,100,48,.6 if v=='A' else .32);crack(b,at,.3,4600)
    d=L-at-.05;put(b,choir([1046.5,1568,2093],d,4200)*np.exp(-4*T(d)/d)[:,None],at,.4);return finish(air(b,1.4,.32,6500)),H
S={'brilliance':brilliance,'annihilate':annihilate,'witness':witness,'lightspeed':lightspeed,'prism':prism}
if __name__=='__main__':
    for n,f in S.items():
        for v in'AB':
            x,H=f(v);wavfile.write(f'{n}_{v}.wav',SR,(x*32767).astype(np.int16));m=x.mean(1);h=SR//10
            F=np.fft.rfftfreq(h,1/SR);row=[]
            for i in range(0,len(m)-h,h):
                P=abs(np.fft.rfft(m[i:i+h]*np.hanning(h)))**2;row.append('%.0f/%.0f'%(10*np.log10((m[i:i+h]**2).mean()+1e-9),(P*F).sum()/P.sum()))
            lo=(abs(np.fft.rfft(m))**2);ff=np.fft.rfftfreq(len(m),1/SR);print(n,v,'len %.2f hit %.2f sub%% %.0f'%(len(m)/SR,H,100*lo[ff<150].sum()/lo.sum()),' '.join(row[:16]))
