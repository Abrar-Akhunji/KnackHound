"""Sound for the 8-second sample. Times are the picture's own events. Rewrite them for a new film."""
from soundkit import *
start(8)
put(drone(33,6),0,1.5); put(boom(),.4,.5); put(sweep(2.2,150,1400),1,.25)
for i in range(3): put(bell(62+[0,7,12][i],1.6),3.7+i*.32,.5,i*.4-.4); put(tick(60),3.7+i*.32,.4)
put(sweep(.4,2000,200,False),5.75,.3); put(clunk(33),6.02,.7)
put(drone(38,1.8),6.2,1.2); put(boom(),6.5,.7); put(bell(74,2),7,.35)
save()
