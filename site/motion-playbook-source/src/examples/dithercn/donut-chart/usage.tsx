import { DonutChart } from "@/components/dithercn/donut-chart";

const data = [
  { label: "North America", value: 48210 },
  { label: "Europe", value: 31870 },
  { label: "Asia Pacific", value: 17430 },
];

export function Regions() {
  return <DonutChart data={data} label="Requests today" />;
}

export default Regions;
