import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "assets/sample-3");
const asset = process.argv[2] || "vintage-camera-hero";
const label = asset.startsWith("polaroid") ? "Hand-drawn vintage Polaroid-style instant camera" : "Hand-drawn vintage bellows camera";
const source = join(output, `${asset}-source.png`);
const temporary = mkdtempSync(join(tmpdir(), "wedding-camera-"));
const [width, height] = execFileSync("magick", ["identify", "-format", "%w %h", source], { encoding: "utf8" }).trim().split(" ");

function trace(name, colour, conversion) {
  const bitmap = join(temporary, `${name}.pbm`);
  const vector = join(temporary, `${name}.svg`);
  execFileSync("magick", [source, ...conversion, bitmap]);
  execFileSync("potrace", [bitmap, "--svg", "--color", colour, "--turdsize", "6", "--alphamax", "1", "--opttolerance", "0.2", "--output", vector]);
  const group = readFileSync(vector, "utf8").match(/<g\b[\s\S]*<\/g>/)?.[0];
  if (!group) throw new Error(`No paths found for ${name}`);
  return group;
}

const pale = trace("silhouette", "#f1d3d0", ["-alpha", "extract", "-threshold", "50%", "-negate"]);
const ink = trace("ink", "#942c35", ["-background", "white", "-alpha", "remove", "-colorspace", "Gray", "-threshold", "55%"]);
// Slightly uneven rainbow bands sit beneath the original body outlines.
const stripes = asset.startsWith("polaroid")
  ? `<g id="polaroid-rainbow">${["#d65b59", "#e69a5e", "#edc46e", "#87a78e", "#7b9eb8"].map((colour, index) => {
    const left = 350 + index * 25;
    const right = left + 25;
    return `<path fill="${colour}" d="M${left} 298 Q${left - 3} 410 ${left + 1} 540 L${right + 1} 540 Q${right - 3} 410 ${right} 298Z"/>`;
  }).join("")}</g>`
  : "";
const vector = join(output, `${asset}.svg`);
writeFileSync(vector, `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}"><title>${label}</title>${pale}${stripes}${ink}</svg>\n`);
execFileSync("rsvg-convert", ["--output", join(output, `${asset}.png`), vector]);
console.log(`Exported transparent camera SVG and ${width} × ${height} PNG.`);
