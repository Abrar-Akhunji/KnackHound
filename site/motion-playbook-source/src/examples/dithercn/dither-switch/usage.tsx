import { DitherSwitch } from "@/components/dithercn/dither-switch";

export function AutoDeploy() {
  return (
    <div className="flex items-center gap-3">
      <DitherSwitch id="auto-deploy" color="blue" defaultChecked />
      <label htmlFor="auto-deploy" className="text-sm">
        Auto-deploy
      </label>
    </div>
  );
}

export default AutoDeploy;
