"""Sound for the 8-second sample. Times are the picture's own events. Rewrite them for a new film."""
from soundkit import *
start(8)
put(motor(7.1),0,1.3); put(motor(7.1,40),0,.5)
g=1.6/1.15
for i in range(6):
    t=(.3+.8)/1.15+(i-1)*g
    if t>0: put(clunk(45),t,.9,-.3); put(clunk(52),t+.03,.6,.3); put(noise(.25,3000,9000)*np.exp(-T(.25)/.07),t+.12,.12)
for i in range(28): put(wood(74+(i%4==0)*5),i*g/6,.16,(-1)**i*.5)
for i,m in enumerate([50,57,62,57]*3): put(marimba(m+12),i*g/3+.1,.28)
put(sweep(1.4,200,700),5.6,.35); put(clunk(38),7,1.2); put(boom(),7,.6)
save()
