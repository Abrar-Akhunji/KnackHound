export type BenchmarkResult = { count: number; total: number };

const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

export function BenchmarkMeasure({ count, total }: BenchmarkResult) {
  return (
    <>
      <meter aria-hidden="true" min={0} max={total} value={count} />
      <data className="kh-bench-value" value={count}>
        <strong>{count} / {total}</strong>
        <small>{percent.format(count / total)}</small>
      </data>
    </>
  );
}
