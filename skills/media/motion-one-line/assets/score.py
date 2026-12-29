"""Sound for the 8-second sample. Times are the picture's own events. Rewrite them for a new film."""
from soundkit import *
start(8)
for m,t,d in ((50,.1,1.7),(57,1.6,1.5),(55,2.9,1.4),(54,4.1,1.7),(62,5.6,2.3)): put(cello(m,d),t,.75)
for t,d in ((.1,4.4),(6,1)): x=noise(d,2500,7000); y=T(d); put(x*(.6+.4*np.sin(2*np.pi*3.1*y))*np.clip((d-y)/.1,0,1)*np.clip(y/.05,0,1),t,.045)
for i,m in enumerate([74,78,81,86]): put(piano(m,1.8),4.6+i*.22,.28,.2)
for m in (50,62,69,74): put(piano(m,2),7,.38)
save()
