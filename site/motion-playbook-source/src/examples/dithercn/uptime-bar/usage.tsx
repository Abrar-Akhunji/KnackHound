import { UptimeBar } from "@/components/dithercn/uptime-bar";

const days = [
  { date: "2026-10-11", uptime: 1 },
  { date: "2026-10-12", uptime: 0.9962, note: "Elevated latency on writes." },
  { date: "2026-10-13", uptime: 1 },
];

export function ApiStatus() {
  return <UptimeBar label="API" days={days} />;
}

export default ApiStatus;
