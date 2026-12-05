import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "assets/sample-3");
const temporary = mkdtempSync(join(tmpdir(), "wedding-vector-"));
const width = 480;
const height = 504;
const groups = [];

execFileSync("magick", [join(output, "hero-original.gif"), "-coalesce", join(temporary, "frame-%d.png")]);

function trace(frame, threshold, colour, name, alpha = false) {
  const bitmap = join(temporary, `${name}.pbm`);
  const vector = join(temporary, `${name}.svg`);
  const conversion = alpha
    ? [frame, "-alpha", "extract", "-threshold", threshold, "-negate"]
    : [frame, "-background", "white", "-alpha", "remove", "-colorspace", "Gray", "-threshold", threshold];
  execFileSync("magick", [...conversion, bitmap]);
  execFileSync("potrace", [bitmap, "--svg", "--color", colour, "--turdsize", "2", "--alphamax", "1", "--opttolerance", "0.2", "--output", vector]);
  const source = readFileSync(vector, "utf8");
  const group = source.match(/<g\b[\s\S]*<\/g>/)?.[0];
  if (!group) throw new Error(`No vector paths found in ${name}`);
  return group;
}

function svg(content, title) {
  // The old GIF baked an ampersand over the glass. Replace just that area
  // with the original illustration, keeping the surrounding artwork intact.
  const clips = `<defs><clipPath id="without-ampersand"><path clip-rule="evenodd" d="M0 0H480V504H0Z M232 182H260V212H232Z"/></clipPath><clipPath id="glass-repair"><path d="M232 182H260V212H232Z"/></clipPath></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}"><title>${title}</title>${clips}${content}</svg>\n`;
}

for (let index = 0; index < 3; index++) {
  const frame = join(temporary, `frame-${index}.png`);
  const silhouette = trace(join(output, `toast-dance-${index}.webp`), "5%", "#f1d3d0", `pale-${index}`, true);
  const pale = `<g transform="translate(72 28) scale(${336 / 627})">${silhouette}</g>`;
  const ink = trace(frame, "55%", "#942c35", `ink-${index}`);
  const originalInk = trace(join(output, `toast-dance-${index}.webp`), "55%", "#942c35", `original-ink-${index}`);
  const repair = `<g clip-path="url(#glass-repair)"><g transform="translate(72 28) scale(${336 / 627})">${originalInk}</g></g>`;
  const content = pale + `<g clip-path="url(#without-ampersand)">${ink}</g>` + repair;
  groups.push(content);
  const vector = join(output, `hero-vector-${index + 1}.svg`);
  writeFileSync(vector, svg(content, "Gabriel and Edna dancing on a coupe glass"));
  execFileSync("rsvg-convert", ["--width", "1440", "--height", "1512", "--output", join(output, `hero-transparent-${index + 1}.png`), vector]);
}

const animated = groups.map((group, index) => {
  const values = [0, 1, 2].map((frame) => frame === index ? "1" : "0").join(";");
  return `<g opacity="${index === 0 ? 1 : 0}"><animate attributeName="opacity" values="${values}" keyTimes="0;0.333333;0.666667" dur="1.26s" calcMode="discrete" repeatCount="indefinite"/>${group}</g>`;
}).join("");
writeFileSync(join(output, "hero-vector-animated.svg"), svg(animated, "Gabriel and Edna dancing on a coupe glass"));
console.log("Exported three transparent vector frames, three 1440 × 1512 PNGs, and one animated SVG.");
