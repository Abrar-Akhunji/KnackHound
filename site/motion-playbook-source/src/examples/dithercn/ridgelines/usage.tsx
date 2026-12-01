import { Ridgelines } from "@/components/dithercn/ridgelines";

export function Section() {
  return (
    <section className="relative isolate min-h-[420px]">
      <Ridgelines className="absolute inset-0 -z-10" />
    </section>
  );
}

export default Section;
