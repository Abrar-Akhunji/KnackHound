import { BlackHole } from "@/components/dithercn/black-hole";

export function Hero() {
  return (
    <section className="relative isolate min-h-[480px]">
      <BlackHole className="absolute inset-0 -z-10" />
      <h1>Your headline</h1>
    </section>
  );
}

export default Hero;
