import { DitherOrb } from "@/components/dithercn/dither-orb";

export function Hero() {
  return (
    <section className="relative isolate min-h-[480px]">
      <DitherOrb color="purple" className="absolute inset-0 -z-10" />
      <h1>Your headline</h1>
    </section>
  );
}

export default Hero;
