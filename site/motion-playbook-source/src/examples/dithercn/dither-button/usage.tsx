import { DitherButton } from "@/components/dithercn/dither-button";

export function Actions() {
  return (
    <>
      <DitherButton color="blue">Deploy</DitherButton>
      <DitherButton variant="outline" fill="dotted">
        View logs
      </DitherButton>
    </>
  );
}

export default Actions;
