"""Instruments and effects written in code, so nothing needs a licence. Call start(seconds), then put(sound, second, gain, pan), then save()."""
import numpy as np, soundfile as sf, pathlib
from scipy.signal import butter, sosfilt, fftconvolve
H=pathlib.Path(__file__).parent; SR=48000; N=0; BUS=None; rg=np.random.default_rng(7)
f0=lambda m:440*2**((m-69)/12)
def filt(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,"hp",fs=SR,output="sos"),x)
    if hi: x=sosfilt(butter(o,min(hi,23000),"lp",fs=SR,output="sos"),x)
    return x
T=lambda d:np.arange(int(d*SR))/SR
def env(t,a,d,s=0,r=0): return np.minimum(1,t/a)*np.exp(-t/d)
def start(d):
    global N,BUS; N=int(d*SR); BUS=np.zeros((N,2))
def put(x,t,g=1,pan=0):
    b=BUS
    i=int(round(t*SR)); 
    if i>=N or i<0: return
    x=x[:N-i]; l,r=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4); b[i:i+len(x),0]+=x*g*l*1.2; b[i:i+len(x),1]+=x*g*r*1.2
# instruments
def pluck(m,d=.32):
    t=T(.9); f=f0(m); x=sum(np.sin(2*np.pi*f*k*t+.3*k)/k**1.35*np.exp(-t*(3.2+k*1.9)/d*.32) for k in range(1,9)); return x*np.minimum(1,t/.002)*np.exp(-t/d)*.5
def marimba(m):
    t=T(.8); f=f0(m); return (np.sin(2*np.pi*f*t)*np.exp(-t/.17)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t/.045)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t/.018))*np.minimum(1,t/.0015)*.6
def bell(m,d=.9):
    t=T(3); f=f0(m); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t/(d*q)) for r,a,q in ((1,1,1),(2.01,.5,.7),(3.02,.22,.45),(5.4,.1,.22)))*np.minimum(1,t/.002)*.4
def bass(m,d=.36):
    t=T(d+.12); f=f0(m); x=np.sin(2*np.pi*f*t)+.38*np.sin(4*np.pi*f*t)+.16*np.sin(6*np.pi*f*t); return np.tanh(x*1.3)*np.minimum(1,t/.006)*np.clip((d+.1-t)/.09,0,1)*np.exp(-t/.7)*.6
def pad(ms,d):
    t=T(d); x=np.zeros((len(t),2))
    for m in ms:
        for c,(a,b) in enumerate(((0,.07),(.05,-.06))):
            for det in (a,b): x[:,c]+=sum(np.sin(2*np.pi*f0(m+det)*k*t+m)/k**1.8 for k in (1,2,3,4))
    e=np.minimum(1,t/.25)*np.clip((d-t)/.35,0,1); return x*e[:,None]*.035
def kick():
    t=T(.32); ph=2*np.pi*np.cumsum(48+110*np.exp(-t/.022))/SR; return np.sin(ph)*np.exp(-t/.11)+.12*filt(rg.standard_normal(len(t)),2500)*np.exp(-t/.004)
def clap():
    t=T(.25); n=filt(rg.standard_normal(len(t)),900,7000); return n*sum(np.exp(-np.abs(t-o)/.006)*(t>=o) for o in (0,.011,.022))*.28+n*np.exp(-t/.06)*.18
def hat(o=False): t=T(.2); return filt(rg.standard_normal(len(t)),7500)*np.exp(-t/(.06 if o else .018))*.22
def wood(m=76): t=T(.12); return (np.sin(2*np.pi*f0(m)*t)+.5*np.sin(2*np.pi*f0(m)*2.4*t))*np.exp(-t/.022)*.5
def shaker(): t=T(.07); return filt(rg.standard_normal(len(t)),5000,12000)*np.sin(np.pi*t/.07)**2*.12
# sound effects
def sweep(d,a,b,rise=True):
    n=int(d*SR); x=rg.standard_normal(n); out=np.zeros(n); B=1200; fr=np.geomspace(a,b,n//B+1); w=np.hanning(2*B)
    for i in range(0,n-B,B):
        s=x[max(0,i-B):i+B]; F=np.fft.rfft(s*w[-len(s):]); q=np.fft.rfftfreq(len(s),1/SR); c=fr[i//B]; F*=np.exp(-(np.log((q+1)/c)/.42)**2); y=np.fft.irfft(F,len(s)); out[max(0,i-B):i+B]+=y
    u=np.linspace(0,1,n); e=u**2.2*np.clip((1-u)/.06,0,1) if rise else np.sin(np.pi*u**.55)**1.6; out*=e; return out/max(1e-9,np.abs(out).max())*.5
def pop(m=72): t=T(.16); f=f0(m)*(1+1.1*np.exp(-t/.014)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.04)*.6
def click(): t=T(.05); return (filt(rg.standard_normal(len(t)),1800,9000)*np.exp(-t/.003)+.5*np.sin(2*np.pi*1500*t)*np.exp(-t/.006))*.5
def tick(m=96): t=T(.05); return np.sin(2*np.pi*f0(m)*t)*np.exp(-t/.008)*.4
def boom(): t=T(1.1); ph=2*np.pi*np.cumsum(44+70*np.exp(-t/.05))/SR; return np.tanh(1.5*np.sin(ph))*np.exp(-t/.32)*.8+filt(rg.standard_normal(len(t)),200,2600)*np.exp(-t/.035)*.25
def ring(): t=T(.5); return (np.sin(2*np.pi*440*t)+np.sin(2*np.pi*480*t))*(.5+.5*np.sign(np.sin(2*np.pi*22*t)))*np.clip(t/.02,0,1)*np.clip((.5-t)/.03,0,1)*.16
def buzz(): t=T(.26); return filt(np.sign(np.sin(2*np.pi*150*t)),None,1400)*np.exp(-t/.12)*.3

# style instruments
def noise(d,lo,hi): return filt(rg.standard_normal(int(d*SR)),lo,hi)
def rustle(d=.35): t=T(d); return noise(d,1200,9000)[:len(t)]*np.sin(np.pi*t/d)**1.5*(.4+.6*np.abs(np.interp(t,np.linspace(0,d,14),rg.random(14))))*.5
def thud(): t=T(.4); return np.sin(2*np.pi*np.cumsum(70+60*np.exp(-t/.02))/SR)*np.exp(-t/.09)*.7+noise(.4,150,1800)[:len(t)]*np.exp(-t/.02)*.3
def clunk(m=45): t=T(.35); return sum(np.sin(2*np.pi*f0(m)*r*t)*np.exp(-t/q) for r,q in ((1,.1),(2.76,.05),(5.4,.03)))*.35+noise(.35,800,6000)[:len(t)]*np.exp(-t/.012)*.3
def motor(d,m=33): t=T(d); return filt(np.sign(np.sin(2*np.pi*f0(m)*t))*(.7+.3*np.sin(2*np.pi*8*t)),60,420)*np.clip(t/.3,0,1)*np.clip((d-t)/.4,0,1)*.16
def cello(m,d): t=T(d); v=1+.004*np.sin(2*np.pi*5.2*t)*np.clip(t/.5,0,1); ph=2*np.pi*np.cumsum(f0(m)*v)/SR; return filt(sum(np.sin(ph*k)/k**1.15 for k in range(1,12)),70,2600)*np.minimum(1,t/.18)*np.clip((d-t)/.35,0,1)*.3
def piano(m,d=1.6): t=T(d+.6); f=f0(m); return sum(np.sin(2*np.pi*f*k*(1+.0004*k*k)*t)/k**1.5*np.exp(-t*(1+.55*k)/d*1.6) for k in range(1,8))*np.minimum(1,t/.003)*.4
def drop(m=60): t=T(.3); return np.sin(2*np.pi*np.cumsum(f0(m)*(1+1.6*(t/.3)**2))/SR)*np.exp(-t/.07)*np.minimum(1,t/.004)*.5
def drone(m,d): t=T(d); return sum(np.sin(2*np.pi*f0(m+x)*t+x)*a for x,a in ((0,1),(.06,.8),(12.04,.3),(19,.12)))*np.clip(t/1.2,0,1)*np.clip((d-t)/1,0,1)*.2
def snare(): t=T(.22); return noise(.22,900,9000)[:len(t)]*np.exp(-t/.05)*.45+np.sin(2*np.pi*190*t)*np.exp(-t/.04)*.4
def staple(): t=T(.12); return noise(.12,2000,11000)[:len(t)]*(np.exp(-t/.004)+(t>.045)*np.exp(-np.abs(t-.045)/.006))*.6
def chord(ms,t,d,g=1): x=pad(ms,d); i=int(t*SR); x=x[:max(0,N-i)]; BUS[i:i+len(x)]+=x*g
def save(): e=np.ones(N); k=int(.25*SR); e[-k:]=np.linspace(1,0,k); x=BUS*e[:,None]; sf.write(H/"mix_raw.wav",x/max(1e-9,np.abs(x).max())*.8,SR,subtype="PCM_24")
