import { catalogReader, filmRepo } from "./motion-film-kit";
import fallback from "./motion-film-fallback.json";

// Cold-start backup: directions.json at abrar225/motion-film-kit@ae3f7f8718a12515639098fbfa13bdacbc94302d
// (MIT, Abrar Akhunji). Only display metadata. Installation always goes to GitHub.
const source = "https://raw.githubusercontent.com/" + filmRepo + "/main/directions.json";

async function download() {
  const response = await fetch(source, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok || !response.body) throw Error("Unavailable direction list");
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let json = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 256 * 1024) {
      await reader.cancel();
      throw Error("Oversized direction list");
    }
    json += decoder.decode(value, { stream: true });
  }
  return JSON.parse(json + decoder.decode());
}

export const getFilmCatalog = catalogReader(fallback, download);
