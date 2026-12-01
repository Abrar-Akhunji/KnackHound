import { Fire } from "@/components/dithercn/fire";

export function Hero() {
  return (
    <section className="relative isolate min-h-[480px]">
      <Fire height={0.4} className="absolute inset-0 -z-10" />
      <h1>Your headline</h1>
    </section>
  );
}

export default Hero;
