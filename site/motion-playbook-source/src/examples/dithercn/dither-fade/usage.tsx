import { DitherFade } from "@/components/dithercn/dither-fade";

const ChangelogEntries = () => (
  <ul className="space-y-3 p-6 text-sm">
    {["v2.4: faster shaders", "v2.3: new palettes", "v2.2: charts", "v2.1: first release"].map((l) => (
      <li key={l}>{l}</li>
    ))}
  </ul>
);

export function Changelog() {
  return (
    <section className="relative overflow-hidden">
      <ChangelogEntries />
      <DitherFade side="bottom" size={200} />
    </section>
  );
}

export default Changelog;
