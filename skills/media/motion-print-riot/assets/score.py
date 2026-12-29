"""Sound for the 8-second sample. Times are the picture's own events. Rewrite them for a new film."""
from soundkit import *
start(8)
b=.5
for i in range(12): put(kick(),i*b,.9 if i%2==0 else 0); put(snare(),i*b,.75 if i%2 else 0); put(kick(),i*b+.375,.5 if i%4==2 else 0); put(hat(),i*b+.25,.7); put(hat(),i*b+.125,.35)
for t in (.875,3.125,3.25,3.375,3.5,5.125): put(staple(),t,.9)
put(rustle(.5),1.75,1.2); put(sweep(1.2,300,2500,False),1.8,.4); put(boom(),4.25,.6); put(rustle(.3),6,1)
for i,m in enumerate([38,38,45,38,41,38,43,38,38,38,45,41]): put(bass(m,.18),i*b,.45)
for t in (6,6.125,6.5): put(thud(),t,1.1)
put(staple(),6.75,1)
save()
