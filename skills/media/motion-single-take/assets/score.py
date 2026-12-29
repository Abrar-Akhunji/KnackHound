"""Sound for the 8-second sample. Times are the picture's own events. Rewrite them for a new film."""
from soundkit import *
start(8)
put(drone(38,8),0,1.1); put(sweep(1.1,200,900,False),.1,.3); put(sweep(1.2,300,1800,False),1.5,.35)
for i,m in enumerate([62,69,74]): put(bell(m,1.4),.4+i*.55,.25)
put(tick(88),3.1,.7); put(bell(74,1.2),3.1,.5); put(bell(81,1.4),3.22,.4); put(boom(),2.75,.3)
put(sweep(1.8,1200,200,False),4.6,.3)
chord([50,57,62,66,69],5.6,2.4,1.6); put(bell(78,2),6.7,.5)
save()
