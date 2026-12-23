# Equinox's sounds, made from scratch (no samples): bells that beat against themselves, a slow deep rumble and space cracking.
# Each has its hit at a known time (printed), to land with the animation. Run in an empty folder: python3 path/to/equinox.py
import numpy as np, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import lumi as L
from lumi import SR,N,T,put,env,filt,sweep,glide,sub,ring,choir,air,finish,GLASS
from scipy.io import wavfile
L.rng=rng=np.random.default_rng(35)
BELL=[(.5,.5,1.3),(1,1,1),(1.19,.34,.8),(1.56,.26,.6),(2,.5,.7),(2.66,.3,.5),(3.76,.16,.35),(5.1,.08,.25)]
def bell(f,d,k=4.2,beat=.006):
    """struck twice at once, a hair apart: it beats, one pole on each side"""
    x=ring(f,d,BELL,k,.0012);y=ring(f*(1+beat),d,BELL,k,.0012);return x*np.array([1,.35])+y*np.array([.35,1])
def rumble(d,f0,f1,lvl):
    """the floor of it: lvl is a list of (time 0..1, loudness)"""
    t=T(d);e=np.interp(t/d,[a for a,_ in lvl],[b for _,b in lvl]);f=np.interp(t/d,[0,1],[f0,f1])*(1+.03*np.sin(2*np.pi*3.1*t));p=2*np.pi*np.cumsum(f)/SR
    x=np.tanh(1.8*(np.sin(p)+.5*np.sin(2*p+.6)+.32*np.sin(3.02*p)+.2*np.sin(5.03*p)));n=filt(rng.standard_normal((len(t),2)),40,190)
    return(x[:,None]*.8+n*2.2)*e[:,None]
def spin(d,r0,r1,lo,hi,k=2.):
    """wind going round the head, faster and faster"""
    t=T(d);u=t/d;p=2*np.pi*np.cumsum(r0+(r1-r0)*u**k)/SR;x=sweep(d,[(0,lo),(1,hi)],.6);a=.5+.5*np.sin(p);x[:,0]*=.25+.75*a;x[:,1]*=.25+.75*(1-a);return x
def split(buf,at,g,n=9,spread=.3):
    """space cracking: dry splinters, then glass a little out of tune"""
    for i in range(n):
        q=rng.uniform(.006,.022);s=at+spread*(i/n)**1.6;y=filt(rng.standard_normal((N(q),2)),900,9000)*env(q,.0004,5,.003)[:,None];y*=np.array([1+(i%2)*.8,1.8-(i%2)*.8])*.6;put(buf,y,s,g*(1-.5*i/n))
        put(buf,ring(rng.uniform(1500,4200),.2,GLASS,6),s,g*.12)
def thud(buf,at,g,f=92,d=.9):
    put(buf,sub(d,f,34,5,1.5,4.2),at,g);put(buf,filt(np.tanh(3*glide(d*.5,f*2.4,f*1.3,12)*env(d*.5,.002,5)),130,900),at,g*.4)
def rev(x):return x[::-1]

def eqpos():
    H=.41;W=1.045;B=np.zeros((N(2.4),2))                    # the two leave, cross over, and land W after
    put(B,rev(bell(572,.4,5)),0,.3);put(B,bell(572,1.7,4.6),H,.6);put(B,bell(858,1.5,5.2,-.005),H+.09,.4)
    d=W;t=T(d)/d;s=sweep(d,[(0,700),(.5,2600),(1,600)],.5)*(np.sin(np.pi*t)**1.4)[:,None];p=np.cos(np.pi*t);a=s.copy();a[:,0]*=.55+.45*p;a[:,1]*=.55-.45*p
    q=sweep(d,[(0,420),(.5,1300),(1,380)],.5)*(np.sin(np.pi*t)**1.4)[:,None];q[:,0]*=.55-.45*p;q[:,1]*=.55+.45*p;put(B,a,H,.42);put(B,q,H,.42)
    for i,f in enumerate((858,572)):thud(B,H+W+i*.045,.5,105,.4);put(B,bell(f*2,.7,6),H+W+i*.045,.2)
    return finish(air(B,1.3,.3)),H
def eqneg():
    H=2.73;B=np.zeros((N(4.7),2))
    put(B,bell(286,2.4,3.2),.05,.34);put(B,bell(429,2.,3.4,-.007),.5,.24);put(B,bell(572,1.6,3.6),.95,.24)
    put(B,rumble(H+.05,42,64,[(0,0),(.25,.35),(.55,.8),(.94,1),(1,0)]),0,.3);put(B,spin(H-.06,.8,9,260,2100)*np.linspace(0,1,N(H-.06))[:,None]**1.5,0,.62)
    split(B,1.4,.5,10,.25);split(B,2.1,.3,6,.15)                                                     # the colours turn over
    t=T(1.3)/1.3;put(B,choir([143,151.5,214.5],1.3,1400)*(np.sin(np.pi*t)**1.2)[:,None],1.35,.8)     # two halves of a tone that do not agree
    put(B,rev(bell(572,.8,4)),H-.82,.4)
    thud(B,H,1.05,88,1.3);thud(B,H+.07,.5,120,.4);split(B,H+.02,.6,14,.5);put(B,bell(143,1.9,2.6),H,.62);put(B,bell(286,1.9,3),H+.01,.42);put(B,bell(858,1.6,4.4,-.006),H+.16,.2)
    return finish(air(B,2.0,.34,4200),drive=1.4),H
def eqnull():
    H=1.3;B=np.zeros((N(2.9),2));d=H-.03;t=T(d)/d
    put(B,bell(572,1.2,4),.02,.32);put(B,spin(d,1.2,8,900,3200)*(t**1.6)[:,None],0,.42);put(B,glide(d,1144,143,-1.6)*t**2,0,.12)
    put(B,choir([286,429,572],d,2400)*(t**1.8)[:,None],0,.5);put(B,rev(bell(1144,.7,4.4)),H-.72,.34)
    thud(B,H,.95,84,.8);split(B,H,.28,5,.12)                                                          # shut: what rings on is dull and far
    x=filt(bell(286,1.5,3.6)+bell(572,1.5,4.2)*.7,hi=900);put(B,x,H,.75);put(B,choir([143,214.5],1.4,520)*np.exp(-3.4*T(1.4)/1.4)[:,None],H,.6);return finish(air(B,1.5,.3,3000)),H
def eqzero():
    H=1.96;B=np.zeros((N(4.7),2));d=H-.13;t=T(d)/d
    a=glide(d,143,572,-2.2,'saw');b=glide(d,1430,572,2.2,'saw');two=np.stack([filt(a,hi=1800),filt(b,hi=2600)],1);put(B,two*(t**1.5)[:,None],0,.1)   # minus from below, plus from above, one note where they meet
    put(B,rumble(d,40,58,[(0,0),(.3,.4),(.96,1),(1,0)]),0,.3);put(B,spin(d,1,13,300,3600)*(t**1.7)[:,None],0,.55)
    put(B,bell(143,1.6,3),.02,.35);put(B,bell(572,.75,4.6),.98,.4);put(B,rev(bell(858,.6,4)),d-.6,.35)
    thud(B,H,1.15,96,1.6);split(B,H,.5,12,.4)                                                         # a breath of nothing, then the beam
    d=1.35;t=T(d);e=np.minimum(1,t/.012)*np.interp(t/d,[0,.62,1],[1,.75,0]);w=np.tanh(2.4*(np.sin(2*np.pi*48*t)+.6*np.sin(2*np.pi*96.7*t+.4)+.45*np.sin(2*np.pi*143*t)+.3*np.sin(2*np.pi*287.5*t)))
    put(B,filt(w,60,1500)*e*(1+.2*np.sin(2*np.pi*23*t)),H,.42);put(B,sweep(d,[(0,3400),(.4,1700),(1,420)],1.1)*e[:,None],H,.62);put(B,choir([286,572,858],d,3600)*e[:,None],H,.7)
    put(B,bell(286,2.2,2.6),H+.02,.5);put(B,bell(572,2.2,3,-.006),H+1.2,.34);return finish(air(B,2.0,.32),drive=1.5),H
def eqwake():
    H=1.3;B=np.zeros((N(3.3),2));d=H-.04;t=T(d)/d
    for i,f in enumerate((572,429,643.5)):put(B,bell(f,1.4,3.8,.006 if i%2 else -.006),.03+i*.3,.4)
    put(B,rumble(d,44,60,[(0,0),(.95,1),(1,0)]),0,.22);put(B,choir([286,429,572],d)*(t**2)[:,None],0,.6);put(B,spin(d,1,8,500,3000)*(t**2)[:,None],0,.4);put(B,rev(bell(858,.7,4)),H-.72,.35)
    thud(B,H,.9,100,1.);split(B,H,.3,8,.4)
    for f,g in((286,.5),(572,.5),(858,.36),(1144,.2)):put(B,bell(f,1.9,3.2),H,g)
    d=1.7;put(B,choir([286,429,572,858],d,3600)*np.exp(-3.6*T(d)/d)[:,None],H,.7);return finish(air(B,1.8,.34)),H
SET={'eqpos':eqpos,'eqneg':eqneg,'eqnull':eqnull,'eqzero':eqzero,'eqwake':eqwake}
if __name__=='__main__':
    for n,f in SET.items():
        x,H=f();wavfile.write(f'{n}.wav',SR,(x*32767).astype(np.int16));m=x.mean(1);h=SR//5
        lo=abs(np.fft.rfft(m))**2;ff=np.fft.rfftfreq(len(m),1/SR);print(n,'len %.2f hit %.2f sub%% %.0f mid%% %.0f'%(len(m)/SR,H,100*lo[ff<150].sum()/lo.sum(),100*lo[(ff>300)&(ff<4000)].sum()/lo.sum()),' '.join('%.0f'%(10*np.log10((m[i:i+h]**2).mean()+1e-9)) for i in range(0,len(m)-h,h)))
