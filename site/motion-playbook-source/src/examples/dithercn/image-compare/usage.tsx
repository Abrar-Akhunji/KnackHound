import { ImageCompare } from "@/components/dithercn/image-compare";

export function Showcase() {
  return (
    <ImageCompare
      src="/photos/launch.jpg"
      alt="The launch pad at dawn, dithered and original"
      className="w-full rounded-xl"
    />
  );
}

export default Showcase;
