import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";
import { loadFont as loadReem } from "@remotion/google-fonts/ReemKufi";
import { Easing } from "remotion";

const readex = loadReadex("normal", { weights: ["400", "600", "700"], subsets: ["arabic", "latin"] });
const reem = loadReem("normal", { weights: ["600", "700"], subsets: ["arabic", "latin"] });

// Mirrors references/style/style-tokens.json ("ink" theme)
export const C = {
  bg: "#0E1412",
  bgDeep: "#070B0A",
  surface: "#18211E",
  text: "#F2EBDD",
  textDim: "rgba(242,235,221,0.35)",
  accent: "#FF7A3D",
  positive: "#3FB8AF",
  alert: "#E5484D",
  glow: "#FFB37A",
  chick: "#FFD45C",
  chickShade: "#F0B93A",
};

export const F = {
  ar: readex.fontFamily,
  accent: reem.fontFamily,
};

export const EASE = Easing.bezier(0.22, 1, 0.36, 1);
export const W = 1080;
export const H = 1920;
