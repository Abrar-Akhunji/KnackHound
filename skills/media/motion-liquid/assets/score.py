"""Sound for the 8-second sample. Times are the picture's own events. Rewrite them for a new film."""
from soundkit import *
start(8)
chord([50,57,62,66],0,4.2,1.5); chord([43,55,62,67],4,2.2,1.6); chord([50,57,62,69],6,2,1.6)
for t,m in ((.3,50),(1.35,57),(1.7,62),(2.05,66),(3.1,64),(3.5,59),(3.85,52)): put(drop(m),t,.8,(m%3-1)*.4)
put(boom(),4.3,.5); put(sweep(1,150,700),3.9,.4); put(sweep(1.2,900,200,False),6,.3); put(drop(69),6.9,.6); put(bell(74,1.6),7.1,.3)
save()
