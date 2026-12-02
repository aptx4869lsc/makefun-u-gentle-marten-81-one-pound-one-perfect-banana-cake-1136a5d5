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

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = "/output";

interface Ingredient {
  name: string;
  amount: number;
  unit: string;
}

function parseAmount(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

function normaliseUnit(unit: string): string {
  const u = unit.trim().toLowerCase();
  if (["g", "gram", "grams"].includes(u)) return "g";
  if (["kg", "kilo", "kilos"].includes(u)) return "kg";
  if (["ml", "millilitre", "milliliter"].includes(u)) return "ml";
  if (["l", "litre", "liter"].includes(u)) return "l";
  if (["cup", "cups"].includes(u)) return "cup";
  if (["tbsp", "tablespoon", "tablespoons"].includes(u)) return "tbsp";
  if (["tsp", "teaspoon", "teaspoons"].includes(u)) return "tsp";
  return u;
}

function toGrams(amount: number, unit: string): number {
  switch (unit) {
    case "g": return amount;
    case "kg": return amount * 1000;
    case "cup": return amount * 240;
    case "tbsp": return amount * 15;
    case "tsp": return amount * 5;
    default: return amount;
  }
}

function readIngredients(dir: string): Ingredient[] {
  const out: Ingredient[] = [];
  let names: string[];
  try {
    names = fs.readdirSync(dir).sort();
  } catch {
    return out;
  }
  for (const name of names) {
    const full = path.join(dir, name);
    let st: fs.Stats;
    try {
      st = fs.statSync(full);
    } catch {
      continue;
    }
    if (!st.isFile()) continue;
    let text = "";
    try {
      text = fs.readFileSync(full, "utf8");
    } catch {
      continue;
    }
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z \-]*?)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)\s*([A-Za-z]+)\s*$/);
      if (!m) continue;
      out.push({ name: m[1].trim().toLowerCase(), amount: parseAmount(m[2]), unit: normaliseUnit(m[3]) });
    }
  }
  return out;
}

function main(): void {
  const ings = readIngredients(INPUT_DIR);
  const byName = new Map<string, number>();
  for (const ing of ings) {
    byName.set(ing.name, (byName.get(ing.name) || 0) + toGrams(ing.amount, ing.unit));
  }

  const flour = byName.get("flour") || 0;
  const sugar = byName.get("sugar") || 0;
  const banana = byName.get("banana") || byName.get("bananas") || 0;
  const butter = byName.get("butter") || 0;
  const egg = byName.get("egg") || byName.get("eggs") || 0;

  const perCake = { flour: 200, sugar: 100, banana: 120, butter: 100, egg: 1 };
  const limits: number[] = [];
  if (flour > 0) limits.push(Math.floor(flour / perCake.flour));
  if (sugar > 0) limits.push(Math.floor(sugar / perCake.sugar));
  if (banana > 0) limits.push(Math.floor(banana / perCake.banana));
  if (butter > 0) limits.push(Math.floor(butter / perCake.butter));
  if (egg > 0) limits.push(Math.floor(egg / perCake.egg));

  const cakes = limits.length ? Math.min(...limits) : 0;

  const result = { cakes, ingredients: byName };
  const text = JSON.stringify(result, null, 2) + "\n";

  try {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  } catch {
    // output dir may already exist
  }
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.txt"), text);
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.json"), text);
}

main();
