import { Dropzone } from "@/components/dithercn/dropzone";

const upload = (files: File[]) => console.info(`${files.length} accepted`);

export function Attachments() {
  return (
    <Dropzone
      accept="image/*,application/pdf"
      maxSize={10 * 1024 * 1024}
      maxFiles={5}
      onFilesChange={({ accepted }) => upload(accepted)}
    />
  );
}

export default Attachments;
