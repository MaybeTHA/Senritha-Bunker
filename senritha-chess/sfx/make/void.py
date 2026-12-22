# Void Monarch's sounds, made from scratch: low, detuned, a tritone in every chord, sucked in before each hit
from lumi import *
CLANK=[(1,1,1),(1.71,.8,.8),(2.43,.7,.65),(3.87,.5,.5),(5.13,.4,.35),(7.3,.25,.2)]
BELL=[(.5,.6,1.4),(1,1,1),(1.19,.7,.9),(1.56,.45,.7),(2.0,.5,.6),(2.74,.3,.45),(3.9,.2,.3)]
def suck(d,f0=500,f1=2600,p=2.5):return sweep(d,[(0,f0),(1,f1)],.8)*((T(d)/d)**p)[:,None]
def dark(freqs,d,bend=1.,cut=1700,k=3.5,a=.05):
    """a low choir whose pitch slides by the factor bend"""
    t=T(d);x=np.zeros((len(t),2));g=bend**(t/d)
    for f in freqs:
        for i in range(5):
            p=2*np.pi*np.cumsum(f*(1+(i-2)*.0045)*g*(1+.006*np.sin(2*np.pi*(3.1+.4*i)*t+i)))/SR+i*1.9
            s=sum(np.sin(p*h)/h**1.05 for h in range(1,9));x[:,0]+=s*(.5+.16*(i-2));x[:,1]+=s*(.5-.16*(i-2))
    x=filt(x/len(freqs)/4,110,cut);return x*(np.minimum(1,t/a)*np.exp(-k*t/d))[:,None]
def whisper(d,n=16):
    """breath in short grains, left and right"""
    b=np.zeros((N(d),2))
    for i in range(n):
        g=rng.uniform(.05,.12);x=filt(rng.standard_normal(N(g)),rng.uniform(1200,2600),rng.uniform(3500,6500))*np.sin(np.pi*T(g)/g)**2
        put(b,st(x/np.abs(x).max(),rng.uniform(-.9,.9)),rng.uniform(0,d-g)*.9,rng.uniform(.3,1))
    return b*np.exp(-2.2*T(d)/d)[:,None]
def clank(buf,at,f,g,d=.28):
    put(buf,ring(f,d,CLANK,6),at,g);put(buf,filt(rng.standard_normal((N(.03),2)),1500,7000)*env(.03,.0006,6,.01)[:,None],at,g*1.3)
def growl(d,f0,f1,cut=900):
    t=T(d);return filt(np.tanh(1.5*glide(d,f0,f1,2,'saw'))*(1+.5*np.sin(2*np.pi*27*t)),90,cut)*np.minimum(1,t/.03)*np.exp(-3.5*t/d)
def bind(v):                                                 # a mark burned into a piece
    H=.14;A=v=='A';L=1.7 if A else 1.1;b=np.zeros((N(L),2));put(b,suck(H,600,3200),0,.5)
    boom(b,H,.9 if A else .5,95,40,.85 if A else .5);put(b,ring(233 if A else 311,1.1 if A else .8,BELL,5),H,.2)
    d=L-H-.05;put(b,dark([146.8,207.7,311.1],d,.86),H,.75);put(b,whisper(d),H,.2);return finish(air(b,1.4 if A else .9,.3,3800)),H
def forge(v):                                                # the piece becomes a Void Knight: plates lock, then a growl
    H=.26;A=v=='A';L=1.8 if A else 1.2;b=np.zeros((N(L),2));put(b,suck(H,400,2400),0,.4)
    for i,(at,f) in enumerate(((0,330),(.085,392),(.17,466))):clank(b,H+at,f,.2+.03*i)
    at=H+.27;boom(b,at,.9 if A else .5,110,42,.85 if A else .5);crack(b,at,.35,2600);clank(b,at,277 if A else 370,.3,.8)
    d=L-at-.05;put(b,growl(d,98,65 if A else 80,1100),at,.45 if A else .3);put(b,dark([146.8,220,311.1],d,1.06),at,.6);return finish(air(b,1.2 if A else .8,.26,4200)),H
def shell(v):                                                # the Knight's armour breaks and the piece underneath is left
    H=.14;A=v=='A';L=1.4 if A else 1.0;b=np.zeros((N(L),2));put(b,suck(H,900,2600),0,.3)
    crack(b,H,.75,2800);clank(b,H,294,.35,.45);boom(b,H,.6 if A else .35,120,48,.7 if A else .4)
    for i in range(12):put(b,st(ring(rng.uniform(700,2600)*(1-.03*i),.16,CLANK,6)[:,0],rng.uniform(-.8,.8)),H+.03+.55*(i/12)**1.4,.13*(1-i/16))
    d=L-H-.1;put(b,dark([207.7,293.7],d,.62),H+.05,.55);return finish(air(b,1.0 if A else .7,.24,4200)),H
def call(v):                                                 # pulled through a rift: in at 0, out at H
    H=.14;A=v=='A';L=1.3 if A else .95;b=np.zeros((N(L),2))
    put(b,sweep(.2,[(0,2800),(1,350)],.7)*env(.2,.01,2.5)[:,None],0,.5);put(b,glide(.16,520,120,3)*env(.16,.005,2),0,.3)
    put(b,filt(glide(.24,90,430,-1.5,'saw'),hi=1500)*env(.24,.03,3),H,.28);put(b,sweep(.3,[(0,450),(1,2400)],.7)*env(.3,.04,4)[:,None],H,.4)
    boom(b,H,.7 if A else .4,100,45,.75 if A else .45);d=L-H-.05;put(b,dark([174.6,246.9],d,1.12),H,.65);put(b,whisper(d,10),H,.14)
    return finish(air(b,1.3 if A else .9,.32,3800)),H
def pin(v):                                                  # the attacker is caught: a dead stop, then chains pull tight
    H=.14;A=v=='A';L=2.0 if A else 1.4;b=np.zeros((N(L),2));put(b,suck(H,500,1800),0,.35)
    crack(b,H,.7,2000);boom(b,H,1.4 if A else .7,105,34,1. if A else .65)
    at=H+.13
    for i in range(9):clank(b,at,[523,466,587,440,494][i%5]*rng.uniform(.97,1.03),.15,.14);at+=.034+.007*i
    clank(b,at,233,.42,.7);boom(b,at,.4,95,50,.45);d=L-H-.05;put(b,dark([110,155.6,233.1],d,.94),H,.7);return finish(air(b,1.4 if A else .9,.26,3600)),H
def unseal(v):                                               # chains strain, snap, and the power comes back
    H=.55;A=v=='A';L=3.0 if A else 2.1;b=np.zeros((N(L),2));t=T(H)
    put(b,suck(H,250,3000,2.2),0,.5);put(b,filt(glide(H,55,150,-1.5,'saw')*(1+.6*np.sin(2*np.pi*19*t)),90,1400)*(t/H)**1.6,0,.4)
    for i in range(8):clank(b,H*(1-(1-i/8)**1.5)*.94,380+45*i,.05+.017*i,.14)
    crack(b,H,1.,3000);clank(b,H,349,.4,.5)
    for i in range(10):clank(b,H+.05+.5*(i/10)**1.3,rng.uniform(420,980),.13*(1-i/13),.16)          # links falling
    boom(b,H,1.9 if A else 1.0,120,32,1.1 if A else .7);put(b,growl(1.2,130,58,1300),H,.5 if A else .35)
    d=L-H-.1;put(b,dark([146.8,220,293.7,349.2,415.3],d,1.02,2600,3,.09),H+.05,1.05);put(b,ring(146.8,d,BELL,4),H,.25)
    return finish(air(b,2.0 if A else 1.2,.32,4200)),H
def spent(v):                                                # the power runs out
    H=.05;A=v=='A';L=2.3 if A else 1.6;b=np.zeros((N(L),2));d=L-.15
    put(b,dark([311.1,440,622.3],d,.33,1500,2.6),H,1.);put(b,sweep(d,[(0,2600),(1,220)],.8)*env(d,.04,3.5)[:,None],H,.25)
    for i,g in enumerate((.75,.55,.35,.18) if A else (.6,.35)):
        for q,z in((0,1),(.14,.6)):put(b,sub(.3,85-6*i,42,6),H+i*.46+q,g*z*.7);put(b,filt(sub(.12,190,110,6),130,900),H+i*.46+q,g*z*.6)
    put(b,ring(207.7,1.2,BELL,4),H,.16);return finish(air(b,1.6 if A else 1.0,.32,3000)),H
V={'bind':bind,'forge':forge,'shell':shell,'call':call,'pin':pin,'unseal':unseal,'spent':spent}
if __name__=='__main__':
    for n,f in V.items():
        for v in'AB':
            x,H=f(v);wavfile.write(f'{n}_{v}.wav',SR,(x*32767).astype(np.int16));m=x.mean(1);h=SR//10
            row=['%.0f'%(10*np.log10((m[i:i+h]**2).mean()+1e-9)) for i in range(0,len(m)-h,h)]
            P=abs(np.fft.rfft(m))**2;ff=np.fft.rfftfreq(len(m),1/SR);q=lambda a,c:100*P[(ff>=a)&(ff<c)].sum()/P.sum()
            print(n,v,'len %.2f hit %.2f'%(len(m)/SR,H),'<150 %.0f 150-600 %.0f 600-2500 %.0f >2500 %.0f'%(q(0,150),q(150,600),q(600,2500),q(2500,22050)),' '.join(row[:22]))
