/** The 77 animation classifications extracted from the four reference videos, and the 41 free Oversight sections. */

export interface VideoClass { id: number; name: string; category: string; ref: string }

const C1 = "3D & Spatial Animations";
const C2 = "Creative Galleries & Carousels";
const C3 = "Typography & Scroll Animations";
const C4 = "WebGL, Shaders & Particle Effects";
const C5 = "Transitions & Experimental UI";
const C6 = "Experimental Interactive Components";

// [id, name, category, where it was seen: video, timestamp, site]
const RAW: [number, string, string, string][] = [
  [1, "3D Orbit Gallery", C1, "182250 02.00-03.97s"], [2, "3D Product Tumbling", C1, "182252 03.33-05.23s Juicylads"],
  [3, "Multi-Axis Object Rotation", C1, "182252 03.33-05.23s"], [4, "Isometric 3D Environment", C1, "182252 07.83-09.20s Lanternwick"],
  [5, "Low-Poly Interactive World", C1, "182252 00-01.93s"], [6, "3D Camera Fly-through", C1, "182252 00-01.93s"],
  [7, "Camera Orbit Animation", C1, "182252 07.83-09.20s"], [8, "Cinematic Camera Push-in", C1, "182251 11.77-13.07s digitalpanda"],
  [9, "Spatial Parallax", C1, "182286 12.93-14.80s"], [10, "3D Diorama Navigation", C1, "182251 11.77-13.07s"],
  [11, "3D Architectural Animation", C1, "182286 12.93-14.80s"], [12, "Floating 3D Object", C1, "182286 06.23-08.10s nexplayground"],
  [13, "Vehicle Path Animation", C1, "182251 05.30-06.63s Expedia Route 66"], [14, "3D Camera Follow", C1, "182251 05.30-06.63s"],
  [15, "Ambient Environmental Animation", C1, "182252 00-01.93s wind turbine"],
  [16, "Curved Image Carousel", C2, "182250 03.97-05.90s"], [17, "Infinity Loop Image Carousel", C2, "182252 09.20-11.20s Kringle"],
  [18, "Möbius-like Ribbon Gallery", C2, "182252 09.20-11.20s"], [19, "Cylindrical Image Gallery", C2, "182250 03.97-05.90s"],
  [20, "3D Perspective Grid Gallery", C2, "182286 11.37-12.93s"], [21, "Depth-Based Image Gallery", C2, "182286 11.37-12.93s"],
  [22, "Immersive Thumbnail Wall", C2, "182286 11.37-12.93s"], [23, "Stacked Project Carousel", C2, "182286 04.77-06.23s"],
  [24, "3D Bookshelf Carousel", C2, "182251 03.60-05.30s stripe.press"], [25, "Interactive Polaroid Gallery", C2, "182251 06.63-08.30s"],
  [26, "Animated Cutout Collage", C2, "182251 02.23-03.60s"], [27, "Interactive Sticker Canvas", C2, "182252 06.53-07.83s Kisscut"],
  [28, "Expanding Editorial Grid", C2, "182251 10.03-11.77s"], [29, "Floating Image Cards", C2, "182286 09.90-11.37s"],
  [30, "Kinetic Typography", C3, "182252 03.33-05.23s"], [31, "Oversized Typography Animation", C3, "182286 03.03-04.77s"],
  [32, "Scroll Text Fill", C3, "182250 05.90-07.67s"], [33, "Scroll Text Distortion", C3, "182250 07.67-09.40s"],
  [34, "Wave Typography", C3, "182250 07.67-09.40s"], [35, "Stretched Typography", C3, "182252 03.33-05.23s"],
  [36, "Progressive Text Highlight", C3, "182250 05.90-07.67s"], [37, "Stacked Typography Reveal", C3, "182286 06.23-08.10s"],
  [38, "Scroll-Driven Storytelling", C3, "182251 05.30-06.63s"], [39, "Layered Typography Animation", C3, "182286 12.93-14.80s"],
  [40, "Image Displacement Animation", C4, "182286 09.90-11.37s"], [41, "Radial Blur Transition", C4, "182286 09.90-11.37s"],
  [42, "Water Ripple Distortion", C4, "182251 13.07-16.00s"], [43, "Animated Water Caustics", C4, "182251 13.07-16.00s"],
  [44, "Text Refraction Effect", C4, "182251 13.07-16.00s"], [45, "Organic Surface Animation", C4, "182251 13.07-16.00s"],
  [46, "Point Cloud Portrait", C4, "182250 13.83-16.77s"], [47, "Particle Dispersion", C4, "182250 13.83-16.77s"],
  [48, "Particle Reconstruction", C4, "182250 13.83-16.77s"], [49, "Pixel Mosaic Animation", C4, "182250 00-02.00s"],
  [50, "Dynamic Texture Mapping", C4, "182250 11.60-13.83s"], [51, "Floating Leaf Animation", C4, "182251 13.07-16.00s"],
  [52, "Duotone 3D Rendering", C4, "182286 12.93-14.80s"],
  [53, "Grid Tile Reveal", C5, "182250 00-02.00s"], [54, "Block Mask Transition", C5, "182250 00-02.00s"],
  [55, "Radial Tunnel Zoom", C5, "182286 00-01.70s"], [56, "Eye Portal Transition", C5, "182286 08.10-09.90s"],
  [57, "Infinite Zoom Transition", C5, "182286 08.10-09.90s"], [58, "Fullscreen-to-Card Transition", C5, "182286 03.03-04.77s"],
  [59, "Shared Element Layout Transition", C5, "182286 03.03-04.77s"], [60, "Image Mask Reveal", C5, "182252 01.93-03.33s"],
  [61, "Layered Image Transition", C5, "182252 01.93-03.33s"], [62, "Dynamic Color Theme Transition", C5, "182252 03.33-05.23s"],
  [63, "3D Card Flip", C5, "182251 06.63-08.30s"], [64, "3D Perspective Tilt", C5, "182286 01.70-03.03s"],
  [65, "Staggered Card Animation", C5, "182286 01.70-03.03s"], [66, "Animated Sunburst", C5, "182286 00-01.70s"],
  [67, "Logo Scale Reveal", C5, "182286 00-01.70s"],
  [68, "3D Page Curl", C6, "182252 05.23-06.53s"], [69, "Scroll-Driven Notebook Animation", C6, "182252 05.23-06.53s"],
  [70, "Realistic Page Flip", C6, "182252 05.23-06.53s"], [71, "Interactive Exploded View", C6, "182250 09.40-11.60s"],
  [72, "Interactive Head Reveal", C6, "182250 09.40-11.60s"], [73, "Retro CRT Computer Showcase", C6, "182250 11.60-13.83s"],
  [74, "Screen-within-Screen Transition", C6, "182251 11.77-13.07s"], [75, "Character Sprite Animation", C6, "182250 00-02.00s"],
  [76, "Paper-Cut Environment", C6, "182251 08.30-10.03s"], [77, "Interactive Character Sphere", C6, "182250 13.83-16.77s"],
];

export const VIDEO_CLASSES: VideoClass[] = RAW.map(([id, name, category, ref]) => ({ id, name, category, ref }));

export interface OversightSection { n: number; name: string; category: string; slug: string; kind: "studio" | "evergrid" }

const S = (n: number, name: string, category: string, slug: string): OversightSection => ({ n, name, category, slug, kind: "studio" });
const E = (n: number, name: string, category: string, slug: string): OversightSection => ({ n, name, category, slug, kind: "evergrid" });

export const OVERSIGHT: OversightSection[] = [
  S(1, "Collage", "Portfolio hero", "portfolio-collage"), S(2, "Signal & Soil", "Scroll story", "signal"),
  S(3, "Condensation", "Scroll story", "condensation"), S(4, "Transmission", "Scroll story", "transmission"),
  S(5, "Florilegium", "Scroll story", "florilegium"), S(6, "Joiner", "Scroll story", "joiner"),
  S(7, "Vinyl", "Portfolio hero", "portfolio-vinyl"), S(8, "Cyanotype", "Scroll story", "cyanotype"),
  S(9, "Parlor", "Hero section", "prompt-parlor"), S(10, "Rootsong", "Scroll story", "rootsong"),
  S(11, "Horizon", "Hero section", "prompt-horizon"), S(12, "Herbarium", "Scroll story", "herbarium"),
  E(13, "Home — Product Showcase 01", "Template", "evergrid-home-product-showcase-01"),
  S(14, "Studio", "Pricing section", "pricing-studio"), S(15, "Choice", "Pricing section", "pricing-choice"),
  S(16, "Murmur", "Hero section", "prompt-murmur"),
  E(17, "Product — Integrations 01", "Template", "evergrid-product-integrations-01"),
  S(18, "Folio", "Portfolio hero", "portfolio-folio"), S(19, "License", "Pricing section", "pricing-license"),
  S(20, "Phototropism", "Scroll story", "phototropism"),
  E(21, "Home — Hero 01", "Template", "evergrid-home-hero-01"), S(22, "Pigment", "Scroll story", "pigment"),
  E(23, "Pricing — Pricing 01", "Template", "evergrid-pricing-pricing-01"),
  E(24, "Home — Features 01", "Template", "evergrid-home-features-01"), E(25, "Home — Features 02", "Template", "evergrid-home-features-02"),
  E(26, "About Us — Team 01", "Template", "evergrid-about-us-team-01"),
  E(27, "Case Studies — Use Cases 01", "Template", "evergrid-case-studies-use-cases-01"),
  E(28, "Blog — Blog 01", "Template", "evergrid-blog-blog-01"), E(29, "Home — Use Cases 01", "Template", "evergrid-home-use-cases-01"),
  E(30, "Contact — Contact 01", "Template", "evergrid-contact-contact-01"), E(31, "Blog — Hero 01", "Template", "evergrid-blog-hero-01"),
  E(32, "Home — Footer 01", "Template", "evergrid-home-footer-01"), E(33, "About Us — Other 01", "Template", "evergrid-about-us-other-01"),
  E(34, "Product — Hero 01", "Template", "evergrid-product-hero-01"), E(35, "Home — CTA 01", "Template", "evergrid-home-cta-01"),
  E(36, "About Us — Features 01", "Template", "evergrid-about-us-features-01"), E(37, "About Us — Features 02", "Template", "evergrid-about-us-features-02"),
  E(38, "Product — How It Works 01", "Template", "evergrid-product-how-it-works-01"), E(39, "Home — Navigation 01", "Template", "evergrid-home-navigation-01"),
  E(40, "Product — Features 01", "Template", "evergrid-product-features-01"), E(41, "Home — FAQ 01", "Template", "evergrid-home-faq-01"),
];
