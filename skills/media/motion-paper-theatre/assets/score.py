"""Sound for the 8-second sample. Times are the picture's own events. Rewrite them for a new film."""
from soundkit import *
start(8)
for i in range(8): put(rustle(.18),i*.11,.5,(-1)**i*.6)
for i,m in enumerate([62,66,69,74,71,69,66,64,62,66,69,74]): put(piano(m,1.1),.95+i*.4,.42,.2)
for i,m in enumerate([38,43,45]): put(piano(m,1.8),.95+i*1.6,.5,-.2)
put(rustle(.5),1.4,.5); put(wood(70),3.5,.9); put(wood(65),3.75,.8); put(thud(),4.35,.5)
for i in range(3): put(rustle(.4),5.7+i*.25,.8,i*.4-.4)
put(thud(),6.8,.9)
for m in (50,62,66,69,74): put(piano(m,2),7,.4)
save()
