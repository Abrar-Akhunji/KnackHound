import {
  DitherTabs,
  DitherTabsContent,
  DitherTabsList,
  DitherTabsTrigger,
} from "@/components/dithercn/dither-tabs";

export function Project() {
  return (
    <DitherTabs defaultValue="overview" color="blue">
      <DitherTabsList aria-label="Project">
        <DitherTabsTrigger value="overview">Overview</DitherTabsTrigger>
        <DitherTabsTrigger value="deploys">Deploys</DitherTabsTrigger>
      </DitherTabsList>
      <DitherTabsContent value="overview">…</DitherTabsContent>
      <DitherTabsContent value="deploys">…</DitherTabsContent>
    </DitherTabs>
  );
}

export default Project;
