// @ts-nocheck
/* Classic Motion Playbook effects (the original 130), preserved as-is.
   Split into legacyBuild() (HTML per category) and legacyInit() (DOM wiring) so the expanded shell can host them. */
const C={sc:['Scroll','Scroll effects','Motion driven by scroll position. Previews play on their own, or drag the scrubber.'],tx:['Text','Text effects','Type that reveals, rolls and reacts.'],cu:['Cursor','Cursor effects','Pointer-driven interaction. Works with touch drags too.'],im:['Images','Image effects','How award sites reveal and move photography.'],cm:['Camera','Camera motion','Fake a camera with scale, blur and perspective.'],wg:['3D','3D and WebGL','Depth, tilt, rings and particles.'],bg:['Backgrounds','Motion and fluid backgrounds','Liquid, generative and pointer-reactive backdrops.'],pp:['Paper','Paper and cutouts','Torn edges, layered paper dioramas, folds and peels.'],gx:['Graphics','Graphic styles and textures','Print, glass, sticker and knockout looks.'],cr:['Creatures','Creatures, pixels and play','Original characters, bubbles and tactile button animations.'],ui:['UI','UI components and pop-ups','The interface pieces behind polished sites.'],ld:['Loading','Loading and transitions','Entrances, exits and page changes.'],ly:['Layout','Layout and structure','Grids and compositions that feel designed.'],mi:['Micro','Micro-interactions','Small details that make a site feel alive.'],tk:['Toolkit','GSAP, Astro and libraries','The tools behind the effects, with working examples.']};
const spr=(r,s,m)=>r.flatMap((l,y)=>[...l].map((c,x)=>m[c]?`${x*s}px ${y*s}px 0 ${m[c]}`:'')).filter(Boolean).join(',');
const PET=spr(['..XXXXX..','.XXXXXXX.','XXWBXXWBX','XXXXXXXXX','XXXXXXXXX','.XXXXXXX.','.X.X.X.X.'],6,{X:'var(--ac)',W:'#fff',B:'#111'});
const bp=(r,s)=>{let d='';for(let i=0;i<=48;i++){const a=i/48*6.283,q=r*(1+.14*Math.sin(a*3+s)+.07*Math.sin(a*5-s*2));d+=(i?'L':'M')+(150+Math.cos(a)*q*1.3).toFixed(1)+' '+(110+Math.sin(a)*q*.8).toFixed(1)}return d+'Z'};
const DIO=(()=>{const L=[['#cfe0ea','0 100%,0 38%,16% 30%,32% 42%,50% 24%,68% 40%,84% 28%,100% 44%,100% 100%'],['#a9c28a','0 100%,0 52%,14% 44%,30% 56%,48% 40%,66% 56%,82% 46%,100% 58%,100% 100%'],['#79a257','0 100%,0 66%,20% 58%,38% 70%,56% 56%,76% 70%,100% 62%,100% 100%'],['#4f7b37','0 100%,0 80%,24% 74%,46% 84%,70% 72%,100% 82%,100% 100%']];return '<div class=dio><div class=dl style="--m:6"><i style="background:#e2582d;clip-path:circle(7% at 72% 24%)"></i></div>'+L.map((l,n)=>`<div class=dl style="--m:${14+n*16}"><i style="background:${l[0]};clip-path:polygon(${l[1]})"></i></div>`).join('')+'</div>'})();
const s6=[1,2,3,4,5,6],mqx='SCROLL ✦ CREATE ✦ ANIMATE ✦ ',rw=h=>`<div>${[0,1].map(()=>[0,1,2,3,4].map(k=>`<i class=ph style="filter:hue-rotate(${k*40+h*70}deg)"></i>`).join('')).join('')}</div>`;
const T=[
['sc','Smooth scroll','Inertia scrolling that feels buttery.','Lenis','',null,'const lenis = new Lenis({ lerp: 0.1 })'],
['sc','Parallax layers','Layers drift at different speeds to fake depth.','CSS / GSAP ScrollTrigger','s','<i class=b style="--k:160;left:14%"></i><i class=b style="--k:60;left:46%;background:var(--ac)"></i><i class=b style="--k:-100;left:76%;background:var(--hi);width:48px;height:48px"></i>'],
['sc','Horizontal scroll','Vertical scrolling drives a sideways gallery.','ScrollTrigger','s',`<div class=hs>${s6.map(n=>`<i>0${n}</i>`).join('')}</div>`],
['sc','Scroll scrub','Animation progress is tied to scroll position.','ScrollTrigger scrub','s','<i class=sq></i>'],
['sc','SVG path drawing','A line draws itself as you scroll.','stroke-dashoffset','s','<svg viewBox="0 0 200 100" width="80%" style="color:var(--ac)"><path pathLength="1" d="M8 80C50 0 90 120 130 40S190 30 192 10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" style="stroke-dasharray:1px;stroke-dashoffset:max(0px,calc((1 - var(--p)*1.05)*1px))"/></svg>'],
['sc','Velocity marquee','A strip that skews with your real scroll speed.','Lenis velocity','',`<div class=mq><div><span>${mqx}</span><span>${mqx}</span></div></div><b class=hn>Scroll the page to skew it</b>`],
['sc','Pinned sections','A section sticks while its content animates.','ScrollTrigger pin','',null,'ScrollTrigger.create({ pin: true, scrub: 1 })'],
['sc','Stacking cards','Cards pile on top of each other.','position: sticky','',null,'.card { position: sticky; top: 0 }'],
['sc','Highlighter sweep','A marker highlight grows across key words.','background-size + progress','s','<p>Highlight what <mark class=mk2>matters most</mark> as you scroll.</p>'],
['sc','Spinning scroll badge','A circular label rotates with your scroll.','SVG textPath + rotate','s','<svg viewBox="0 0 120 120" width="130" style="transform:rotate(calc(var(--p)*360deg))"><defs><path id="bc" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs><text font-size="11" font-weight="500" fill="currentColor"><textPath href="#bc" textLength="270">SCROLL · SCROLL · SCROLL · SCROLL ·</textPath></text><circle cx="60" cy="60" r="6" fill="var(--ac)"/></svg>'],
['tx','Split text reveal','Letters rise in a stagger.','GSAP SplitText','','<h2 class=sp data-sp="Create Magic"></h2>'],
['tx','Scroll text fill','Words light up one by one.','ScrollTrigger','s','<p>'+'Great design stays invisible until you scroll and feel it'.split(' ').map(w=>`<span class=w>${w}</span>`).join(' ')+'</p>'],
['tx','Text scramble','Random characters resolve into text.','GSAP ScrambleText','','<h2 class=scr data-t="DECODE ME">DECODE ME</h2>'],
['tx','Kinetic typography','Text that waves and skews.','CSS / GSAP','','<h2 class=kn data-sp="KINETIC TYPE"></h2>'],
['tx','Rolling text hover','Letters roll up and swap on hover.','CSS','','<a class=rl><span data-x="Hover me">Hover me</span></a>'],
['tx','Shine text','A highlight sweeps across the letters.','background-clip: text','','<h2 class=sh>Shine</h2>'],
['tx','Variable font hover','Weight and width react to the cursor.','font-variation-settings','',null,'font-variation-settings: "wght" 800'],
['tx','Curved text ticker','Text rides along a wavy path.','SVG textPath animate','','<svg viewBox="0 0 300 220" width="100%" height="100%" style="color:var(--fg)"><path id="wv" d="M-20 140C40 40 110 40 150 110S250 180 320 80" fill="none"/><text font-size="22" font-weight="300" fill="currentColor"><textPath href="#wv"><animate attributeName="startOffset" from="0%" to="-50%" dur="10s" repeatCount="indefinite"/>CREATE ✦ MOTION ✦ CREATE ✦ MOTION ✦ CREATE ✦ MOTION ✦ CREATE ✦ MOTION ✦ CREATE ✦ MOTION ✦</textPath></text></svg>'],
['cu','Custom cursor and morph','A lagging follower that grows over links.','JS lerp','p','<i class=fo data-l=".14"></i><button class="bt k hv">View</button>'],
['cu','Magnetic button','The button is pulled toward the cursor.','GSAP quickTo','p','<button class="bt k mg">Magnetic</button>'],
['cu','Spotlight reveal','Only the area near the cursor is visible.','CSS gradient mask','p','<b style="font:300 26px var(--ff)">Hidden message</b><i class=ov></i>'],
['cu','Image trail','Tiles trail behind the cursor and fade.','JS','pt','<b style="color:var(--mu)">Move or drag here</b>'],
['cu','Fluid blob cursor','A liquid, metaball-style cursor.','SVG goo filter','',null,'filter: url(#goo)'],
['cu','Ribbon trail','A smooth ribbon follows the pointer and fades.','Canvas','pc','<canvas data-k=rib></canvas>'],
['im','Image reveal','A photo unwraps with a clip-path and a settling zoom.','clip-path + scale','','<div class=rvi><i class=ph></i></div>'],
['im','Ken Burns','Slow cinematic pan and zoom on a still.','CSS keyframes','','<div class=kb><i class=ph></i></div>'],
['im','Image parallax','The photo moves inside a fixed frame.','translateY + overflow','s','<div class=pf><i class=ph></i></div>'],
['im','Infinite image marquee','Rows of images glide in opposite directions.','CSS / GSAP','',`<div class=mr>${rw(0)}${rw(1)}</div>`],
['im','Image sequence scrub','Frames play with scroll, like product pages.','canvas + frames','',null,'ctx.drawImage(frames[i], 0, 0)'],
['im','Displacement hover','Photos ripple like liquid under the cursor.','Three.js shader','',null,'uniform sampler2D uDisp;'],
['im','Blinds reveal','A photo opens in slats, one after another.','CSS stagger','','<div class=bl3>'+[0,1,2,3,4,5,6,7].map(n=>`<i class=ph style="--i:${n}"></i>`).join('')+'</div>'],
['im','Mask shape morph','A photo mask morphs from a star to a gem.','clip-path polygon','','<div class=mmo><i class=ph></i></div>'],
['im','Zoom-out gallery','A single image pulls back to reveal a grid.','scale + progress','s','<div class=zg>'+[...Array(9).keys()].map(n=>`<i class=ph style="filter:hue-rotate(${n*35}deg)"></i>`).join('')+'</div>'],
['cm','Push-in zoom','The camera dives through nested frames.','scale + progress','s','<div class=zl>'+[1,2,3,4,5].map(n=>`<i style="--n:${n}"></i>`).join('')+'</div><b class=zt>Push in</b>'],
['cm','Rack focus','Focus shifts from near to far.','filter: blur','s','<b class=rk style="left:12%;bottom:24%;filter:blur(calc(var(--p)*8px))">Near</b><b class=rk style="right:12%;top:18%;font-size:26px;filter:blur(calc((1 - var(--p))*8px))">Far</b>'],
['cm','Fly-through','The camera travels through 3D planes.','CSS 3D / R3F','s','<div class=pw><div class=fz>'+[0,1,2,3,4].map(n=>`<i style="--n:${n}"></i>`).join('')+'</div></div>'],
['cm','Orbit camera','Move across the preview to orbit the object.','CSS 3D / OrbitControls','p','<div class=pw><div class=cu><i></i><i></i><i></i><i></i><i></i><i></i></div></div>'],
['cm','Camera pan','Layers shift at different rates as you move.','translate + depth','p','<div class=pn style="--m:30"><i class=gdp></i></div><div class=pn style="--m:80"><i class=ph style="left:24%;top:30%;width:96px;height:62px"></i><i class=ph style="left:58%;top:52%;width:80px;height:54px;filter:hue-rotate(60deg)"></i></div>'],
['cm','Handheld shake','Subtle shake for a documentary feel.','CSS keyframes','','<div class=hk><i class=ph></i></div>'],
['wg','Particle field','Dots scatter away from the pointer.','Canvas / Three.js','pc','<canvas></canvas><b style="color:var(--mu)">Touch me</b>'],
['wg','Shader gradient','A flowing, animated mesh gradient.','GLSL / CSS','','<i class=au></i><i class=au style="--c:var(--hi);left:38%;animation-delay:-3s"></i><i class=au style="--c:#6fa3c7;left:66%;animation-delay:-5s"></i>'],
['wg','3D card tilt','A card tilts toward the pointer.','CSS perspective','p','<div class="tl t3"><b>Tilt</b></div>'],
['wg','3D flip card','Tap the card to flip it.','backface-visibility','','<div class=pw data-a=tg><div class=fc><i>Front</i><i>Back</i></div></div><b class=hn>Tap the card</b>'],
['wg','Holographic foil','A pastel foil that shifts with the pointer.','gradient + pointer','p','<div class="ho t3">Holo</div>'],
['wg','Interactive 3D scene','A WebGL scene that reacts to the mouse.','Three.js / R3F','',null,'<Canvas><Float><Model /></Float></Canvas>'],
['wg','Physics and fluid','Falling objects and smoke-like fluid.','Rapier / Matter.js','',null,'Engine.create()'],
['wg','3D ring carousel','Cards orbit in a rotating 3D ring.','CSS 3D transforms','','<div class=pw><div class=rg>'+[0,1,2,3,4,5].map(n=>`<i style="--n:${n}">${n+1}</i>`).join('')+'</div></div>'],
['wg','Exploded isometric layers','A stack of plates separates in isometric view.','translateZ + rotate','','<div class=pw data-a=tg><div class=iso><i style="--n:0;--c:var(--ln)"></i><i style="--n:1;--c:var(--ac)"></i><i style="--n:2;--c:var(--hi)"></i><i style="--n:3;--c:var(--fg)"></i></div></div><b class=hn>Tap to explode</b>'],
['wg','Gyroscope rings','Three rings spin on different axes.','CSS 3D keyframes','','<div class=pw><div class=gy><i></i><i></i><i></i></div></div>'],
['wg','Dotted globe','A sphere of points spins and follows the pointer.','Canvas 3D math','pc','<canvas data-k=globe></canvas>'],
['wg','Extruded 3D type','Stacked layers give text real depth.','translateZ layers','p','<div class="t3 ex">'+[...Array(9).keys()].map(n=>`<b style="--n:${n}">3D</b>`).join('')+'</div>'],
['bg','Gooey liquid blobs','Blobs merge like liquid. One follows your pointer.','SVG goo filter','p','<svg width="0" height="0" style="position:absolute"><filter id="goo"><feGaussianBlur stdDeviation="9"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 20 -9"/></filter></svg><div class=goo>'+[0,1,2,3,4].map(n=>`<i style="--i:${n};left:${12+n*17}%;top:${20+n%2*40}%"></i>`).join('')+'<i class=gm data-l=".1"></i></div>'],
['bg','Mesh gradient drift','Soft color fields drift and rotate.','radial-gradient layers','','<i class=mg2></i>'],
['bg','Liquid marble','Stripes warped by animated turbulence.','SVG feTurbulence + displacement','','<svg viewBox="0 0 300 220" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><filter id="lq" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="4" result="t"><animate attributeName="baseFrequency" dur="14s" values=".010;.02;.010" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="t" scale="90" xChannelSelector="R" yChannelSelector="G"/></filter><g filter="url(#lq)"><rect x="-40" y="-40" width="380" height="300" fill="#f1efe8"/><g fill="none" stroke-width="18"><path d="M-30 40H330" stroke="#3f7a1c"/><path d="M-30 90H330" stroke="#cfe0ea"/><path d="M-30 140H330" stroke="#e2582d"/><path d="M-30 190H330" stroke="#0f0f0e"/></g></g></svg>'],
['bg','Starfield warp','Stars streak outward from the center.','Canvas','c','<canvas data-k=warp></canvas>'],
['bg','Dot-grid wave','A dot grid ripples and reacts to the pointer.','Canvas','pc','<canvas data-k=wave></canvas>'],
['bg','Contour lines','Topographic rings that slowly breathe.','SVG + CSS','','<svg class=cl viewBox="0 0 300 220" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="1" style="color:var(--mu)">'+[0,1,2,3,4,5,6,7].map(n=>`<path d="${bp(14+n*13,n)}" style="--d:${5+n}s;animation-delay:-${n}s"/>`).join('')+'</svg>'],
['bg','Pointer glow grid','A soft light follows the pointer over a dot grid.','radial-gradient + pointer','p','<div class=gl2></div>'],
['pp','Torn paper strip','Randomly torn edges, tape and a soft paper shadow.','clip-path: polygon()','','<div class=tpw><div class=tp>Torn paper</div><i class=tape></i></div>'],
['pp','Papercut diorama','Layered paper hills that shift at different depths.','clip-path + parallax','p',DIO],
['pp','Pop-open card','A paper card swings open on a hinge.','3D rotateY','','<div class=pw data-a=tg><div class=gc><div class=gl3><i>Open me</i><i>Hello!</i></div><div class=gr2><b>Pop ✦</b></div></div></div><b class=hn>Tap the card</b>'],
['pp','Page peel','A corner peels back to reveal the page.','@property + clip-path','','<div class=pc2 data-a=tg><b>Peel</b></div><b class=hn>Tap the page</b>'],
['pp','Polaroid fan','Photos fan out like a hand of cards.','rotate + translate','','<div class=pw data-a=tg><div class=fan>'+[0,1,2,3,4].map(n=>`<div style="--n:${n}"><i class=ph style="filter:hue-rotate(${n*45}deg)"></i><u>0${n+1}</u></div>`).join('')+'</div></div><b class=hn>Tap the stack</b>'],
['pp','Cut-paper lettering','Layered paper letters shift with the pointer.','stacked text-shadow','p','<h2 class=cpl>PAPER</h2>'],
['pp','Cutout collage','Shapes with hard shadows, like cut paper.','filter: drop-shadow','','<div class=co><i style="background:var(--fg);--r:-8deg"></i><i style="background:var(--ac);--r:6deg;border-radius:50%"></i><i style="background:var(--hi);--r:-3deg;clip-path:polygon(50% 0,100% 100%,0 100%)"></i></div>'],
['pp','Papercut layers','Stacked layers create depth.','box-shadow stack','','<div class=pl2><i style="inset:0;background:#e9efe1"></i><i style="inset:10px;background:#cfe0bf"></i><i style="inset:20px;background:#a8c78e"></i><i style="inset:30px;background:#6f9a4c"></i></div>'],
['gx','Image-filled text','Letters act as a window onto a photo.','background-clip: text','','<h2 class=kt>KNOCKOUT</h2>'],
['gx','SVG text cutout','Text is punched out of a dark layer.','SVG mask','','<svg viewBox="0 0 300 120" width="100%" height="100%" style="background:linear-gradient(120deg,#a9c28a,#f7e7c2,#9fc4d8,#a9c28a) 0/300% 100%;animation:sh 6s linear infinite"><defs><mask id="cmk"><rect width="300" height="120" fill="#fff"/><text x="150" y="86" text-anchor="middle" font-size="76" font-weight="500" font-family="Geist,system-ui" fill="#000">CUT</text></mask></defs><rect width="300" height="120" fill="#1b1b19" mask="url(#cmk)"/></svg>'],
['gx','Blend-mode text','Text inverts as a shape slides beneath.','mix-blend-mode','','<div class=bm><i></i><h2>DIFFERENCE</h2></div>'],
['gx','Glassmorphism','Frosted glass over color.','backdrop-filter','','<i class=au></i><i class=au style="--c:var(--hi);left:50%"></i><div class=gs>Glass</div>'],
['gx','Neo-brutalism','Thick borders and hard shadows that press down.','border + box-shadow','','<div class=lt><button class=nb>Press me</button></div>'],
['gx','Film grain','Animated noise for an analog feel.','SVG feTurbulence','','<div class=gr>Film grain</div>'],
['gx','Animated halftone','Print-style dots that grow and shrink.','contrast + blend modes','','<div class=hw><div class=ht><i></i><i></i></div></div>'],
['gx','Die-cut sticker','A glossy sticker with a white cut border.','border + gradient shine','p','<div class="stk t3">◕‿◕</div>'],
['gx','Crumpled paper light','A moving light rakes across crumpled paper.','SVG feDiffuseLighting','','<svg viewBox="0 0 300 220" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><filter id="crp" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="7"/><feDiffuseLighting lighting-color="#fffef4" surfaceScale="4"><feDistantLight azimuth="45" elevation="55"><animate attributeName="azimuth" values="0;360" dur="8s" repeatCount="indefinite"/></feDistantLight></feDiffuseLighting></filter><rect width="300" height="220" filter="url(#crp)"/></svg>'],
['cr','Pixel pet','A tiny pixel creature trots after the pointer.','box-shadow pixel art + lerp','p','<i class=pet data-l=".07"><i style="box-shadow:'+PET+'"></i></i><b class=hn>Move or drag. The pet follows</b>'],
['cr','Googly buddies','Little characters whose eyes track the pointer. Tap to squish.','CSS pointer variables','p','<div class=bds>'+[['var(--ac)',1,70],['var(--hi)',2,90],['var(--fg)',1,60]].map(([c,n,h])=>`<div class=bd2 data-a=jelly style="--c:${c};--h:${h}px">${'<span class=ey><i></i></span>'.repeat(n)}</div>`).join('')+'</div>'],
['cr','Bubble burst button','Click to release wobbling bubbles.','DOM particles','','<button class="bt k" data-a=bub>Pop bubbles</button>'],
['cr','Rising bubbles','Translucent bubbles drift upward with a wobble.','Canvas','c','<canvas data-k=bub></canvas>'],
['cr','Jelly button','A click squashes and stretches the button.','CSS keyframes','','<button class="bt k" data-a=jelly style="height:46px;padding:0 28px">Squish me</button>'],
['cr','Confetti burst','A click throws colorful particles.','DOM particles','','<button class="bt k" data-a=pop>Celebrate</button>'],
['cr','Pixel dissolve','A grid of blocks vanishes in random order.','CSS grid + random delay','','<b style="font:300 28px var(--ff)">Revealed</b><div class=pxd>'+Array.from({length:48},()=>`<i style="animation-delay:${(Math.random()*.9).toFixed(2)}s"></i>`).join('')+'</div>'],
['cr','Pixel type resolve','Text sharpens from chunky pixels to clean type.','Canvas imageSmoothing','c','<canvas data-k=pxt></canvas>'],
['cr','Caterpillar scroll indicator','A critter crawls along as you scroll.','CSS sin() + progress','s','<div class=cat>'+[0,1,2,3,4,5,6].map(n=>`<i style="--n:${n}">${n?'':'<u></u>'}</i>`).join('')+'</div><b class=hn>Scroll the page</b>'],
['cr','Hold to confirm','Press and hold to fill the button.','transition on :active','','<button class="bt hd"><span>Hold to confirm</span></button><b class=hn>Press and hold</b>'],
['cr','Letters flee the cursor','Each letter swells and shies away from the pointer.','JS distance field','p','<h2 class=lp>'+[...'Catch me'].map(c=>`<span>${c==' '?'&nbsp;':c}</span>`).join('')+'</h2>'],
['cr','Swarm that chases','A swarm of critters steers toward the pointer.','Canvas steering','pc','<canvas data-k=boid></canvas>'],
['ui','Modal pop-up','A dialog scales in over a blurred backdrop.','transform + backdrop-filter','','<button class="bt k" data-a=tg>Open modal</button><div class=mo><div class=mb><b>Hello</b><p>A springy pop-up dialog.</p><button class="bt k" data-a=tg>Close</button></div></div>'],
['ui','Toast notification','A message slides in and dismisses itself.','transform + timeout','','<button class="bt k" data-a=toast>Save</button><div class=ta>Saved ✓</div>'],
['ui','Bottom sheet','A panel slides up. Tap it to close.','translateY','','<button class="bt k" data-a=tg>Open sheet</button><div class=bs data-a=tg><i></i><b>Bottom sheet</b><span style="color:var(--mu)">Tap to close</span></div>'],
['ui','Tooltip','A hint pops out on hover or focus.','attr() + ::after','','<button class="bt k tt" data-tip="Tooltip pops up">Hover or tap me</button>'],
['ui','Accordion','Sections expand smoothly to fit content.','grid-template-rows','','<div class=acc><div class=tg data-a=tg><b>What is Lenis?</b><div><span>A lightweight smooth-scroll library.</span></div></div><div class=tg data-a=tg><b>What is GSAP?</b><div><span>The standard JavaScript animation toolkit.</span></div></div></div>'],
['ui','Sliding tabs','A pill glides between tabs.','transform: translateX','','<div class=tb><i></i><button class=on2 data-a=tab data-i=0>Work</button><button data-a=tab data-i=1>About</button><button data-a=tab data-i=2>Contact</button></div>'],
['ui','Toggle switch','A springy knob with a color change.','checkbox + CSS','','<label class=sw><input type=checkbox aria-label="Toggle"><i></i></label>'],
['ui','Before and after slider','Drag to compare two states.','clip-path + range','','<div class=ba><i class=a>After</i><i class=z>Before</i><input type=range min=0 max=100 value=50 aria-label="Compare"></div>'],
['ui','Dynamic island pill','A pill morphs between compact and expanded states.','width + height spring','','<div class=dsl data-a=tg><span>Now playing</span><em class=bars><u></u><u style="animation-delay:-.2s"></u><u style="animation-delay:-.4s"></u><u style="animation-delay:-.6s"></u></em></div>'],
['ld','Preloader','A counter runs to 100, then a curtain lifts.','GSAP timeline','r','<b>Welcome</b><div class=cv><b>0</b></div><button class="bt k ab" data-a=pre>Replay</button>'],
['ld','Page transition','A circle expands to reveal the next page.','Framer AnimatePresence','','<b>Page A</b><div class=cp><b>Page B</b></div><button class="bt k ab" data-a=tg>Transition</button>'],
['ld','Fullscreen menu','Staggered links, with a hamburger that becomes an X.','GSAP / Framer Motion','','<div class=mn><a style="--i:0">Work</a><a style="--i:1">About</a><a style="--i:2">Contact</a></div><button class=hb data-a=tg aria-label="Menu"><i></i><i></i></button>'],
['ld','Shared element transition','An image morphs from one page into the next.','Framer layoutId','',null,'<motion.img layoutId="hero" />'],
['ly','Bento grid','Tiles of different sizes in one tidy grid.','CSS grid','','<div class=bn><i style="grid-area:1/1/3/3;--c:var(--fg)"></i><i style="grid-area:1/3/2/5;--c:var(--ac)"></i><i style="grid-area:2/3/3/4;--c:var(--ln)"></i><i style="grid-area:2/4/3/5;--c:var(--hi)"></i></div>'],
['ly','Oversized typography','Giant headings that tighten as you scroll.','clamp() / vw','s','<div class=big>Create</div>'],
['ly','Project hover preview','Hover a name to reveal a preview that follows.','JS lerp','p','<ul class=pl><li style="--c:var(--ac)">Aurora</li><li style="--c:var(--hi)">Nova</li><li style="--c:var(--fg)">Orbit</li></ul><i class=pv data-l=".18"></i>'],
['ly','Asymmetric layout','Overlapping images and text off the grid.','CSS grid + negative margins','',null,'.img { margin-left: -12% }'],
['ly','Split screen','One side stays sticky while the other scrolls.','position: sticky','',null,'.left { position: sticky; top: 0 }'],
['mi','Button fill hover','Color slides in to fill the button.','CSS','','<button class="bt k bf"><span>Hover me</span></button>'],
['mi','Spring physics','Bouncy, natural motion with overshoot.','Framer Motion spring','','<i class=bl></i><button class="bt k ab" data-a=tg>Tap</button>'],
['mi','Stagger list reveal','Items appear one after another.','IntersectionObserver','','<ul class=ls><li style="--i:0">Design</li><li style="--i:1">Motion</li><li style="--i:2">Ship</li></ul>'],
['mi','Counters','Numbers count up when they enter view.','JS','','<b class=ct data-to="2500">0</b>'],
['mi','Ripple click','A wave spreads from the tap point.','JS + CSS','','<button class="bt k rp" data-a=rip>Tap me</button>'],
['tk','GSAP timeline','Sequence tweens with overlap and offsets.','GSAP timeline','','<div class=tq><i class=a></i><i class=c></i><b>Done</b></div>','gsap.timeline().to(a,{}).to(c,{},"-=0.2")'],
['tk','Stagger from center','A grid ripples out from the click point.','GSAP stagger','g','<div class=gd data-a=grid>'+Array.from({length:36},()=>'<i></i>').join('')+'</div><b class=hn>Click any dot</b>'],
['tk','FLIP layout transition','Items glide to new positions after a reorder.','GSAP Flip','','<div class=fl2><i>Design</i><i>Motion</i><i>Build</i><i>Ship</i></div><button class="bt k ab" data-a=flip>Shuffle</button>'],
['tk','Astro view transitions','Persistent elements morph between pages.','Astro ClientRouter','',null,'<ClientRouter /> + transition:name="hero"'],
['tk','Astro islands','Hydrate only the animated components.','Astro client:visible','',null,'<Gallery client:visible />'],
['tk','Framer Motion layout','Layout changes animate automatically.','Framer Motion','',null,'<motion.div layout />'],
['tk','Lottie and Rive','Designer-made vector animations in the browser.','Lottie / Rive','',null,'lottie.loadAnimation({ path })']];
const R=['Animate only transform and opacity.','Respect prefers-reduced-motion.','Simplify or disable 3D and cursor effects on mobile and touch devices.','Use at most 5-7 signature effects per portfolio.','Stack: Lenis + GSAP (ScrollTrigger, SplitText) + Framer Motion + React Three Fiber.','Clean up on unmount (kill ScrollTrigger, cancel rAF) and keep 60fps.'];
export function legacyBuild(){
const CAT=Object.keys(C),pad=n=>String(n).padStart(2,'0');
const H={};let cur='',j=0,rules='',cta='';
T.forEach((t,i)=>{const[c,ti,d,g,f,m,sn]=t;
if(c!=cur){cur=c;j=0;const tg=[...new Set(T.filter(x=>x[0]==c).map(x=>x[3]))].slice(0,4);
H[c]=(H[c]||'')+`<section id="${c}" class="row"><span class="lb">${pad(CAT.indexOf(c)+1)} — ${C[c][0]}</span><h2>${C[c][1]}</h2><p>${C[c][2]}</p></section><div class="cells">${tg.map(x=>`<span>◇ ${x}</span>`).join('')}</div>`}
const hint=m==null?'Concept only. Copy the prompt for your agent.':f.includes('s')?'Scroll the page to drive this preview.':f.includes('p')?'Move your pointer or finger over it. It also animates on its own.':m.includes('data-a')?'Tap it, or watch it loop on its own.':'Loops automatically.';
H[c]=(H[c]||'')+`<article class="fx${j++%2?' alt':''}" id="e${i+1}"><div class="tx2"><span class="idx">${pad(i+1)}</span><h3>${ti}</h3><p>${d}</p><span class="hint">${hint}</span></div><div class="vis">${m!=null?`<div class="st" data-i="${i}" data-f="${f}"></div>`:`<div class="st cn"><code>${(sn||'').replace(/</g,'&lt;')}</code></div>`}</div><div class="ft"><span>◇ ${g}</span><button class="cb" data-n="${i+1}">Copy prompt →</button></div></article>`});
rules=`<section id="rules" class="row"><span class="lb">${pad(CAT.length+1)} — Rules</span><h2>Rules for your AI agent</h2><p>Paste these ahead of any effect prompt.</p></section><div class="rules">${R.map((r,i)=>`<div><b>RULE ${pad(i+1)}</b>${r}</div>`).join('')}</div>`;
cta='<section class="row cta"><h2>Pick five. Ship them well.</h2><p>A few great effects beat a page full of everything.</p><div class="btns" style="margin-top:16px"><button class="bt k cb" data-n="0">Copy all rules</button><a class="bt" href="#top">Back to top ↑</a></div></section><div class="foot"><span>MOTION PLAYBOOK</span><span>© 2026</span></div>';
return {H,rules,cta,count:T.length}}
export function legacyInit(){

const root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const visible=new Set();
const running=new Set();
const enabled=()=>!document.hidden&&!document.body.hasAttribute('data-detail-open');
const animate=()=>enabled()&&!reduced.matches;
const stageAnimate=(st)=>!document.hidden&&!reduced.matches&&(st?.dataset.modal==='1'||!document.body.hasAttribute('data-detail-open'));
{const tj=n=>Array.from({length:n+1},(_,i)=>i/n*100);root.style.setProperty('--torn','polygon('+tj(24).map(x=>`${x.toFixed(1)}% ${(Math.random()*3.2).toFixed(1)}%`).join(',')+','+tj(24).reverse().map(x=>`${x.toFixed(1)}% ${(96.5+Math.random()*3.5).toFixed(1)}%`).join(',')+')')}
function setP(st,p){st.style.setProperty('--p',p.toFixed(3));st.querySelectorAll('.w').forEach((w,i,a)=>w.style.opacity=i/a.length<p*1.05-.05?1:.2)}
function sdrive(){const H=innerHeight;[...visible].filter(st=>st.dataset.f&&st.dataset.f.includes('s')).forEach(st=>{const r=st.getBoundingClientRect();if(r.bottom<0||r.top>H||!st.firstChild)return;setP(st,Math.min(1,Math.max(0,(H-r.top)/(H+r.height))))})}
function halt(st) {
  cancelAnimationFrame(st._r);
  clearInterval(st._iv);
  clearInterval(st._at);
  clearTimeout(st._lp);
  st.querySelectorAll('.scr,.ct').forEach((el) => clearInterval(el._i));
  st.removeAttribute('data-running');
}
function auto(st){if(st._u)return;st._k=(st._k||0)+1;const q=s=>st.querySelector(s),tb=q('.tb'),ac=st.querySelectorAll('.acc .tg'),b=q('[data-a=rip]')||q('[data-a=bub]')||q('[data-a=jelly]')||q('[data-a=pop]');
if(tb)A.tab(st,tb.children[st._k%3+1]);else if(ac.length)ac.forEach((x,i)=>x.classList.toggle('o',i==st._k%2));else if(q('.fl2'))A.flip(st);else if(b){const r=b.getBoundingClientRect();A[b.dataset.a](st,b,{clientX:r.left+r.width/2,clientY:r.top+r.height/2})}else st.classList.toggle('o')}
function ghost(){const t=performance.now()/1e3;running.forEach(st=>{if(st._u||!st.dataset.f||!/[pc]/.test(st.dataset.f)||!st.onpointermove)return;const r=st.getBoundingClientRect(),x=r.left+r.width/2+Math.cos(t*.9)*r.width*.34,y=r.top+r.height/2+Math.sin(t*1.3)*r.height*.3;st.onpointermove({g:1,clientX:x,clientY:y,target:document.elementFromPoint(x,y)||st})})}
document.addEventListener('pointerdown',e=>{const s=e.target.closest('.st');if(s){s._u=1;clearTimeout(s._ut);s._ut=setTimeout(()=>s._u=0,6000)}});
function cv(st){const c=st.querySelector('canvas');c.width=st.clientWidth;c.height=st.clientHeight;return[c.getContext('2d'),c.width,c.height,getComputedStyle(st).color]}
function loop(st, draw) {
  function frame() {
    draw();
    if (stageAnimate(st)) st._r = requestAnimationFrame(frame);
  }
  frame();
}
const K={parts,
wave(st){const[x,w,h,col]=cv(st);let t=0;loop(st,()=>{t+=.03;x.clearRect(0,0,w,h);x.fillStyle=col;const m=st._t||{x:-99,y:-99};for(let i=10;i<w;i+=16)for(let j=10;j<h;j+=16){const d=Math.hypot(i-m.x,j-m.y),r=2+Math.sin(i*.04+j*.03+t*3)*1.2+Math.max(0,1-d/90)*4;x.beginPath();x.arc(i,j,Math.max(.4,r),0,6.28);x.fill()}})},
warp(st){const[x,w,h,col]=cv(st),S=Array.from({length:90},()=>({a:Math.random()*6.28,z:Math.random()}));x.strokeStyle=col;loop(st,()=>{x.clearRect(0,0,w,h);S.forEach(s=>{const z0=s.z;s.z-=.012;if(s.z<=0){s.z=1;s.a=Math.random()*6.28;return}const r0=(1/s.z-1)*14,r1=(1/z0-1)*14;x.globalAlpha=1-s.z;x.beginPath();x.moveTo(w/2+Math.cos(s.a)*r1,h/2+Math.sin(s.a)*r1);x.lineTo(w/2+Math.cos(s.a)*r0,h/2+Math.sin(s.a)*r0);x.stroke()});x.globalAlpha=1})},
bub(st){const[x,w,h,col]=cv(st),B=Array.from({length:26},()=>({x:Math.random()*w,y:Math.random()*h,r:4+Math.random()*14,v:.3+Math.random()*.9,p:Math.random()*6}));let t=0;x.strokeStyle=col;x.fillStyle=col;x.lineWidth=1.2;loop(st,()=>{t+=.03;x.clearRect(0,0,w,h);B.forEach(b=>{b.y-=b.v;if(b.y<-20){b.y=h+20;b.x=Math.random()*w}const bx=b.x+Math.sin(t+b.p)*8;x.globalAlpha=.55;x.beginPath();x.arc(bx,b.y,b.r,0,6.28);x.stroke();x.globalAlpha=.4;x.beginPath();x.arc(bx-b.r*.35,b.y-b.r*.35,b.r*.2,0,6.28);x.fill()});x.globalAlpha=1})},
pxt(st){const[x,w,h,col]=cv(st),o=document.createElement('canvas');let t=0;loop(st,()=>{t+=.012;const s=Math.max(1,Math.round(1+11*Math.abs(Math.sin(t))**2)),sw=Math.ceil(w/s),sh=Math.ceil(h/s);o.width=sw;o.height=sh;const q=o.getContext('2d');q.fillStyle=col;q.font=`500 ${Math.round(Math.min(sh*.5,sw*.24))}px Geist,system-ui`;q.textAlign='center';q.textBaseline='middle';q.fillText('PIXEL',sw/2,sh/2);x.clearRect(0,0,w,h);x.imageSmoothingEnabled=false;x.drawImage(o,0,0,sw*s,sh*s)})},
boid(st){const[x,w,h,col]=cv(st),B=Array.from({length:34},()=>({x:Math.random()*w,y:Math.random()*h,a:Math.random()*6.28}));x.fillStyle=col;loop(st,()=>{x.clearRect(0,0,w,h);const m=st._t||{x:w/2,y:h/2};B.forEach(b=>{let d=Math.atan2(m.y-b.y,m.x-b.x)-b.a;d=Math.atan2(Math.sin(d),Math.cos(d));b.a+=d*.04+Math.sin(b.x*.05+b.y*.03)*.05;b.x=(b.x+Math.cos(b.a)*1.6+w)%w;b.y=(b.y+Math.sin(b.a)*1.6+h)%h;x.save();x.translate(b.x,b.y);x.rotate(b.a);x.beginPath();x.moveTo(7,0);x.lineTo(-5,3.5);x.lineTo(-5,-3.5);x.fill();x.restore()})})},
globe(st){const[x,w,h,col]=cv(st),P=[];for(let i=0;i<220;i++){const y=1-i/110,r=Math.sqrt(1-y*y),a=i*2.4;P.push([Math.cos(a)*r,y,Math.sin(a)*r])}let t=0;x.fillStyle=col;loop(st,()=>{const m=st._t;t+=.01+(m?(m.x/w-.5)*.04:0);x.clearRect(0,0,w,h);const R=Math.min(w,h)*.38,c=Math.cos(t),s=Math.sin(t);P.forEach(p=>{const X=p[0]*c-p[2]*s,Z=p[0]*s+p[2]*c;x.globalAlpha=.25+.75*(Z+1)/2;x.fillRect(w/2+X*R,h/2+p[1]*R,2.2,2.2)});x.globalAlpha=1})},
rib(st){const[x,w,h,col]=cv(st),Pt=[];x.strokeStyle=col;x.lineCap='round';loop(st,()=>{const m=st._t;if(m)Pt.push({x:m.x,y:m.y});if(Pt.length>34||(!m&&Pt.length))Pt.shift();x.clearRect(0,0,w,h);for(let i=1;i<Pt.length;i++){x.lineWidth=i/3.4;x.globalAlpha=i/Pt.length;x.beginPath();x.moveTo(Pt[i-1].x,Pt[i-1].y);x.lineTo(Pt[i].x,Pt[i].y);x.stroke()}x.globalAlpha=1})}};
function scr(e){const t=e.dataset.t;let f=0;clearInterval(e._i);e._i=setInterval(()=>{e.textContent=[...t].map((c,i)=>i<f/2?c:'#@$%&*+?'[Math.random()*8|0]).join('');if(++f>t.length*2)clearInterval(e._i)},35)}
const count=c=>{clearInterval(c._i);let k=0,to=+c.dataset.to;c._i=setInterval(()=>{k+=to/40;c.textContent=Math.round(Math.min(k,to));if(k>=to)clearInterval(c._i)},30)};
function parts(st){const c=st.querySelector('canvas'),x=c.getContext('2d'),w=c.width=st.clientWidth,hh=c.height=st.clientHeight,col=getComputedStyle(st).color;
const P=Array.from({length:70},()=>({x:Math.random()*w,y:Math.random()*hh,vx:Math.random()-.5,vy:Math.random()-.5}));
loop(st,()=>{const m=st._t||{x:-99,y:-99};x.clearRect(0,0,w,hh);x.fillStyle=col;P.forEach(p=>{const dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy)||1;if(d<70){p.x+=dx/d*2.5;p.y+=dy/d*2.5}p.x=(p.x+p.vx+w)%w;p.y=(p.y+p.vy+hh)%hh;x.fillRect(p.x,p.y,3,3)})})}
function wirePointer(st){const f=st.dataset.f||'';if(!/[pc]/.test(f))return;
st.onpointermove=e=>{if(!e.g)st._u=1;const r=st.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,s=st.style;
st._t={x,y};s.setProperty('--x',x+'px');s.setProperty('--y',y+'px');s.setProperty('--u',x/r.width);s.setProperty('--w',y/r.height);
st.classList.toggle('on',!!e.target.closest('.hv'));
const li=e.target.closest('li');if(li)s.setProperty('--pc',li.style.getPropertyValue('--c'));st.classList.toggle('hl',!!li);st.querySelectorAll('.pl li').forEach(x=>x.classList.toggle('on3',x===li));
st.querySelectorAll('.lp span').forEach(q=>{const b=q.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,k=Math.max(0,1-Math.hypot(dx,dy)/90);q.style.transform=`translate(${-dx*k*.6}px,${-dy*k*.6}px) scale(${1+k*.5})`});
const m=st.querySelector('.mg');if(m){const b=m.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;m.style.transform=Math.hypot(dx,dy)<110?`translate(${dx*.4}px,${dy*.4}px)`:''}
if(f.includes('t')){const l=st._l||{x:-99,y:-99};if(Math.hypot(x-l.x,y-l.y)>24){const i=document.createElement('i');i.className='tr';i.style.cssText=`left:${x}px;top:${y}px;background:hsl(${95+x/3} 28% ${42+y/6}%)`;st.append(i);setTimeout(()=>i.remove(),800);st._l={x,y}}}};
st.onpointerleave=()=>{['u','w'].forEach(k=>st.style.setProperty('--'+k,.5));st._t=null;st._u=0;const m=st.querySelector('.mg');if(m)m.style.transform=''}}
function mount(st){const t=T[+st.dataset.i],f=t[4]||'';
halt(st);st.className='st';st.removeAttribute('style');st._t=null;st._l=null;st._u=0;
if(t[5]==null){st.className='st cn';st.innerHTML=`<div class="pb-code-card"><span class="pb-code-dots"><i></i><i></i><i></i></span><code>${(t[6]||'').replace(/</g,'&lt;')}</code></div>`;st.classList.add('in');return}
st.innerHTML=t[5];
st.querySelectorAll('[data-sp]').forEach(e=>e.innerHTML=[...e.dataset.sp].map((c,i)=>`<span style="--i:${i}">${c==' '?'&nbsp;':c}</span>`).join(''));
st.querySelectorAll('.scr').forEach(e=>{if(stageAnimate(st)){e.onpointerenter=e.onclick=()=>scr(e);scr(e)}else e.textContent=e.dataset.t});
st.querySelectorAll('.ct').forEach(e=>stageAnimate(st)?count(e):e.textContent=e.dataset.to);
if(f.includes('s')){if(st.dataset.modal==='1')setP(st,.5);else sdrive();}
if(f.includes('c'))K[st.querySelector('canvas').dataset.k||'parts'](st);
if(f.includes('r')&&stageAnimate(st))A.pre(st);
else if(f.includes('r'))st.querySelector('.cv')?.remove();
if(!stageAnimate(st)){st.classList.add('in');return}
st.setAttribute('data-running','');
if(f.includes('g'))A.grid(st);
if(/\b(sp|rvi|tq|ls|ct|scr|gd|pxd|bl3)\b|data-a=pre/.test(t[5]))st._lp=setTimeout(()=>(st.dataset.modal==='1'||running.has(st))&&stageAnimate(st)&&mount(st),5600);
if(/data-a=(tg|toast|tab|rip|flip|bub|jelly|pop)|\b(rl|acc|bf|tt|hd|mmo)\b/.test(t[5]))st._at=setInterval(()=>auto(st),2400);
requestAnimationFrame(()=>requestAnimationFrame(()=>st.classList.add('in')))}
const A={bub:(st,a,e)=>{const r=st.getBoundingClientRect();for(let i=0;i<10;i++){const s=document.createElement('i'),z=8+Math.random()*16;s.className='bw';s.style.cssText=`left:${e.clientX-r.left+(Math.random()-.5)*30}px;top:${e.clientY-r.top}px;width:${z}px;height:${z}px;--dx:${(Math.random()-.5)*50}px;animation-delay:${i*60}ms`;st.append(s);setTimeout(()=>s.remove(),1900)}},
jelly:(st,a)=>{a.classList.remove('jl');a.offsetWidth;a.classList.add('jl')},
pop:(st,a,e)=>{const r=st.getBoundingClientRect();for(let i=0;i<14;i++){const s=document.createElement('i'),k=i/14*6.28+Math.random()*.4,d=40+Math.random()*40;s.className='ps';s.style.cssText=`left:${e.clientX-r.left}px;top:${e.clientY-r.top}px;--dx:${Math.cos(k)*d}px;--dy:${Math.sin(k)*d}px;background:hsl(${i*26} ${i%2?30:70}% 55%);border-radius:${i%3?'50%':'2px'}`;st.append(s);setTimeout(()=>s.remove(),800)}},
tg:(st,a)=>(a.closest('.tg')||st).classList.toggle('o'),
toast:st=>{st.classList.add('o');setTimeout(()=>st.classList.remove('o'),1800)},
tab:(st,a)=>{st.style.setProperty('--t',a.dataset.i);st.querySelectorAll('.tb button').forEach(b=>b.classList.toggle('on2',b===a))},
rip:(st,a,e)=>{const r=a.getBoundingClientRect(),s=document.createElement('s');s.style.left=e.clientX-r.left+'px';s.style.top=e.clientY-r.top+'px';a.append(s);setTimeout(()=>s.remove(),600)},
pre:st=>{const c=st.querySelector('.cv'),n=c.querySelector('b');clearInterval(st._iv);c.style.transition='none';c.style.transform='none';c.offsetWidth;c.style.transition='';let k=0;st._iv=setInterval(()=>{k=Math.min(100,k+1+(Math.random()*9|0));n.textContent=k;if(k>99){clearInterval(st._iv);setTimeout(()=>c.style.transform='translateY(-100%)',250)}},50)},
grid:(st,a,e)=>{const d=[...st.querySelectorAll('.gd i')],o=(e&&e.target.closest('.gd i'))||d[13],r=o.getBoundingClientRect();d.forEach(i=>{const q=i.getBoundingClientRect(),k=Math.hypot(q.left-r.left,q.top-r.top);i.style.animation='none';i.offsetWidth;i.style.animation=`gp .6s ${k*4}ms`})},
flip:st=>{const l=st.querySelector('.fl2'),k=[...l.children],a=k.map(e=>e.getBoundingClientRect().top);l.append(k[0]);k.forEach((e,i)=>{e.style.transition='none';e.style.transform=`translateY(${a[i]-e.getBoundingClientRect().top}px)`});l.offsetWidth;k.forEach(e=>{e.style.transition='transform .6s cubic-bezier(.2,.8,.2,1)';e.style.transform=''})}};
function cp(t){try{navigator.clipboard.writeText(t).catch(()=>{})}catch(_){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}}
document.addEventListener('click',e=>{const b=e.target.closest('.cb');
if(b){if(b.dataset.c)return;const n=+b.dataset.n,x=n?T[n-1]:0,o=b.textContent;b.dataset.c=1;cp(n?(window.__pbLegacyPrompt?window.__pbLegacyPrompt(n-1):`Implement effect #${n} “${x[1]}” using ${x[3]}. Rules: ${R.join(' ')}`):`Rules for every animation: ${R.join(' ')}`);b.textContent='Copied ✓';setTimeout(()=>{b.textContent=o;delete b.dataset.c},1200);return}

const a=e.target.closest('[data-a]');if(a)A[a.dataset.a](a.closest('.st'),a,e)});
document.addEventListener('input',e=>{const t=e.target;if(t.type=='range'&&t.parentNode.classList.contains('ba'))t.parentNode.style.setProperty('--r',t.value+'%')});
document.querySelectorAll('.st[data-f]').forEach(wirePointer);
window.__pbMountLegacy=(st,index,opts)=>{
  const t=T[index];if(!t)return()=>{};
  st.dataset.i=String(index);
  st.dataset.f=t[4]||'';
  if(opts?.modal)st.dataset.modal='1';
  wirePointer(st);
  mount(st);
  if(opts?.modal)running.add(st);
  if(opts?.modal&&!motionFrame&&running.size)motionFrame=requestAnimationFrame(motionTick);
  return ()=>{halt(st);running.delete(st);st.onpointermove=null;st.onpointerleave=null;};
};
let motionFrame=0;
let pageFrame=0;
let lastY=scrollY,vel=0;
function pageProgress() {
  pageFrame=0;
  PB.style.transform=`scaleX(${scrollY/Math.max(1,root.scrollHeight-innerHeight)})`;
  if(enabled()) sdrive();
}
function scheduleProgress() {
  if(!pageFrame) pageFrame=requestAnimationFrame(pageProgress);
}
function motionTick() {
  motionFrame=0;
  if(document.hidden||reduced.matches||!running.size)return;
  ghost();
  vel+=((scrollY-lastY)-vel)*.15;
  lastY=scrollY;
  const v=Math.max(-25,Math.min(25,vel)).toFixed(2);
  for(const stage of running){
    if(!stageAnimate(stage))continue;
    stage.querySelectorAll('.mq').forEach(m=>m.style.setProperty('--v',v));
    stage.querySelectorAll('[data-l]').forEach(el=>{
      const target=stage._t||{x:stage.clientWidth/2,y:stage.clientHeight/2};
      const damp=Number(el.dataset.l);
      el._x=(el._x||0)+(target.x-(el._x||0))*damp;
      el._y=(el._y||0)+(target.y-(el._y||0))*damp;
      el.style.transform=`translate(${el._x}px,${el._y}px)`;
    });
  }
  motionFrame=requestAnimationFrame(motionTick);
}
function syncStages(reset=false) {
  for (const stage of running) {
    if(stage.dataset.modal==='1')continue;
    if(reset||!visible.has(stage)||!animate()){
      halt(stage);
      running.delete(stage);
    }
  }
  if(enabled()){
    for(const stage of visible){
      if(running.has(stage))continue;
      if(animate()||reset||!stage.firstChild)mount(stage);
      if(animate())running.add(stage);
    }
  }
  if(!motionFrame&&running.size)motionFrame=requestAnimationFrame(motionTick);
}
const io=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting)visible.add(entry.target);
    else visible.delete(entry.target);
  }
  syncStages();
},{threshold:.01});
document.querySelectorAll('.st[data-i]').forEach(stage=>io.observe(stage));
document.addEventListener('visibilitychange',()=>syncStages());
document.addEventListener('pb-detail',()=>syncStages());
reduced.addEventListener('change',()=>syncStages(true));
const PB=document.getElementById('pb');
addEventListener('scroll',scheduleProgress,{passive:true});
document.addEventListener('pb-layout',scheduleProgress);
const hero=document.getElementById('hc');
const canvas=hero?.getContext('2d');
if(!canvas)return;
const pointer={x:-99,y:-99};
let heroVisible=false,heroFrame=0,width=0,height=0,time=0;
function drawHero() {
  heroFrame=0;
  const g=innerWidth<=720?12:9;
  canvas.clearRect(0,0,width,height);
  if(animate())time+=.02;
  for(let x=0;x<width;x+=g)for(let y=0;y<height;y+=g){
    const falloff=y/height;
    let value=(Math.sin(x/g*.3+time)*Math.cos(y/g*.5-time*1.3)*.5+.5)*falloff*falloff*1.7;
    const distance=Math.hypot(x-pointer.x,y-pointer.y);
    if(distance<80)value+=1-distance/80;
    if(value<.12)continue;
    canvas.fillStyle=`hsla(96,48%,40%,${Math.min(1,value)})`;
    canvas.fillRect(x,y,g-2,g-2);
  }
  if(heroVisible&&animate())heroFrame=requestAnimationFrame(drawHero);
}
function syncHero() {
  if(heroVisible&&enabled()){
    if(!heroFrame)heroFrame=requestAnimationFrame(drawHero);
  }else if(heroFrame){
    cancelAnimationFrame(heroFrame);
    heroFrame=0;
  }
}
new ResizeObserver(()=>{
  width=hero.width=hero.clientWidth;
  height=hero.height=hero.clientHeight;
  syncHero();
}).observe(hero);
new IntersectionObserver(([entry])=>{
  heroVisible=entry.isIntersecting;
  syncHero();
}).observe(hero);
hero.onpointermove=(event)=>{
  if(!animate())return;
  const bounds=hero.getBoundingClientRect();
  pointer.x=event.clientX-bounds.left;
  pointer.y=event.clientY-bounds.top;
};
hero.onpointerleave=()=>{pointer.x=-99};
document.addEventListener('visibilitychange',syncHero);
document.addEventListener('pb-detail',syncHero);
reduced.addEventListener('change',syncHero);
}
export function mountLegacyStage(st, index, opts) {
  return typeof window !== "undefined" && window.__pbMountLegacy ? window.__pbMountLegacy(st, index, opts) : () => {};
}
export {T,C,R};
