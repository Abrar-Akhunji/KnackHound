import { RadarChart } from "@/components/dithercn/radar-chart";

export function Evals() {
  return (
    <RadarChart
      axes={["Reasoning", "Coding", "Math", "Writing", "Vision"]}
      series={[
        { label: "Model v3", values: [86, 91, 78, 72, 64] },
        { label: "Model v2", values: [71, 74, 69, 76, 40] },
      ]}
      max={100}
    />
  );
}

export default Evals;
