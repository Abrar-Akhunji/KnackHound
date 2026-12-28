import release from "../../catalog/counts.json";

// Set only after checking the registry. A source build can lead the public CLI.
export const publishedCli = process.env.KNACKHOUND_PUBLISHED_CLI;
export function cliSupportsAdd() {
  return publishedCli === release.version;
}
