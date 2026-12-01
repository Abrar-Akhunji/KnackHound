import { Moire } from "@/components/dithercn/moire";

export function Hero() {
  return (
    <section className="relative isolate min-h-[480px]">
      <Moire className="absolute inset-0 -z-10" />
      <h1>Your headline</h1>
    </section>
  );
}

export default Hero;
