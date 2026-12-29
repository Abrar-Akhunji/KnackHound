"""Sound for the 8-second sample. Times are the picture's own events. Rewrite them for a new film."""
from soundkit import *
start(8)
for i in range(12): put(kick(),i*.5,.9); put(hat(),i*.5+.25,.7)
for i in range(6): put(snare(),i+.5,.6)
for t in (3.5,3.75,4,4.25): put(clap(),t,.8)
for i in range(8): put(tick(80+i),4.5+i/16,.8)
for i,m in enumerate([38,38,41,38,43,38,45,43,38,38,41,36]): put(bass(m,.2),i*.5+.25,.5)
for t in (6,6.25,6.5): put(kick(),t,1); put(snare(),t,.7)
put(boom(),6.5,.8)
save()
