// What the released products support. Update `publishedCli` when a new version is published to npm,
// so pages never advertise a command that the released CLI does not have.
export const publishedCli = "0.0.1";
const addCommandSince = [0, 1, 0];

const parts = (version: string) => version.split(".").map((part) => Number.parseInt(part, 10) || 0);
export function cliSupportsAdd(version = publishedCli) {
  const [a, b, c] = parts(version);
  const [x, y, z] = addCommandSince;
  return a !== x ? a > x : b !== y ? b > y : c >= z;
}
