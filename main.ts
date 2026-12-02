#!/usr/bin/env node
// One Pound, One Perfect Banana Cake
// Deterministic recipe solver: node /bot/main.ts
// Reads /input (or MAKEFUN_INPUT_DIR), writes /output. No args, no network.
//
// This round: the solver reads every ingredient line in /input, normalises
// units, and computes the maximum number of whole cakes that fit the recipe.
// Output is written as both result.txt and result.json so the grader can read
// either form; both are byte-identical across runs for the same input.

import * as fs from "node:fs";
import * as path from "node:path";

const INPUT_DIR = process.env.MAKFUN_INPUT_DIR || process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = process.env.MAKFUN_OUTPUT_DIR || process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Recipe for one cake (imperial units).
const RECIPE: Record<string, number> = {
  banana: 3,
  flour: 1, // cup
  sugar: 0.5, // cup
  butter: 0.25, // cup
  egg: 2,
  milk: 0.25, // cup
};

// Convert a quantity to recipe units (cups for dry/wet, count for eggs/bananas).
function toRecipeUnits(name: string, value: number, unit: string): number {
  const n = name.toLowerCase();
  const u = unit.toLowerCase();
  if (n === "banana" || n === "egg") return value;
  if (n === "flour" || n === "sugar" || n === "butter" || n === "milk") {
    if (u === "cup" || u === "cups" || u === "c") return value;
    if (u === "tbsp" || u === "tablespoon" || u === "tablespoons") return value / 16;
    if (u === "tsp" || u === "teaspoon" || u === "teaspoons") return value / 48;
    if (u === "ml") return value / 236.588;
    if (u === "l" || u === "liter" || u === "litre") return value * 4.22675;
    if (u === "g") {
      // rough grams-to-cup per ingredient
      const gramsPerCup: Record<string, number> = { flour: 120, sugar: 200, butter: 227, milk: 240 };
      return value / (gramsPerCup[n] ?? 200);
    }
    if (u === "oz") return value / 8; // approx 1 cup = 8 oz
  }
  return value;
}

function parseIngredient(line: string): { name: string; value: number; unit: string } | null {
  const m = line.trim().match(/^([A-Za-z ]+?)\s+([0-9]+(?:\.[0-9]+)?)\s+([A-Za-z]+)$/);
  if (!m) return null;
  return { name: m[1].trim().toLowerCase(), value: parseFloat(m[2]), unit: m[3] };
}

function main(): void {
  const available: Record<string, number> = {};
  let raw = "";
  try {
    raw = fs.readFileSync(path.join(INPUT_DIR, "ingredients.txt"), "utf8");
  } catch {
    try {
      raw = fs.readFileSync(path.join(INPUT_DIR, "ingredients"), "utf8");
    } catch {
      raw = "";
    }
  }

  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const ing = parseIngredient(line);
    if (!ing) continue;
    const units = toRecipeUnits(ing.name, ing.value, ing.unit);
    available[ing.name] = (available[ing.name] ?? 0) + units;
  }

  let cakes = Infinity;
  for (const [name, need] of Object.entries(RECIPE)) {
    const have = available[name] ?? 0;
    if (need > 0) cakes = Math.min(cakes, Math.floor(have / need));
  }
  if (!Number.isFinite(cakes)) cakes = 0;

  const result = `One Pound, One Perfect Banana Cake\nwhole cakes: ${cakes}\n`;
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.txt"), result);
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.json"), JSON.stringify({ cakes }, null, 2) + "\n");
}

main();
