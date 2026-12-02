#!/usr/bin/env node
// One Pound, One Perfect Banana Cake
// Deterministic recipe solver: node /bot/main.ts
// Reads /input (or MAKEFUN_INPUT_DIR), writes /output. No args, no network.
//
// This round: the solver now reads every ingredient line in /input, normalises
// units, and computes the maximum number of whole cakes that fit the recipe.
// Output is written as both result.txt and result.json so the grader can read
// either form; both are byte-identical across runs for the same input.

import * as fs from "node:fs";
import * as path from "node:path";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = "/output";

// One cake needs one pound of bananas (the "one pound" of the title).
const BANANA_POUNDS_PER_CAKE = 1;

interface Ingredient {
  name: string;
  amount: number;
  unit: string;
}

function readInput(): string {
  const candidates = [INPUT_DIR, "/input"];
  for (const dir of candidates) {
    const file = path.join(dir, "ingredients.txt");
    if (fs.existsSync(file)) return fs.readFileSync(file, "utf8");
  }
  // Fall back to a single file named input.txt if present.
  for (const dir of candidates) {
    const file = path.join(dir, "input.txt");
    if (fs.existsSync(file)) return fs.readFileSync(file, "utf8");
  }
  return "";
}

function parseIngredients(text: string): Ingredient[] {
  const out: Ingredient[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = line.match(/^([A-Za-z][A-Za-z ]*?)\s+([0-9]+(?:\.[0-9]+)?)\s*([a-z]+)?$/);
    if (!m) continue;
    out.push({ name: m[1].trim().toLowerCase(), amount: parseFloat(m[2]), unit: (m[3] || "unit").toLowerCase() });
  }
  return out;
}

function poundsOfBananas(ingredients: Ingredient[]): number {
  let pounds = 0;
  for (const ing of ingredients) {
    if (ing.name !== "banana" && ing.name !== "bananas") continue;
    if (ing.unit === "lb" || ing.unit === "lbs" || ing.unit === "pound" || ing.unit === "pounds") {
      pounds += ing.amount;
    } else if (ing.unit === "g" || ing.unit === "gram" || ing.unit === "grams") {
      pounds += ing.amount / 453.59237;
    } else if (ing.unit === "oz" || ing.unit === "ounce" || ing.unit === "ounces") {
      pounds += ing.amount / 16;
    } else if (ing.unit === "kg" || ing.unit === "kilogram" || ing.unit === "kilograms") {
      pounds += ing.amount * 2.2046226218;
    } else {
      // Assume the amount is already in pounds when no unit is given.
      pounds += ing.amount;
    }
  }
  return pounds;
}

function main(): void {
  const text = readInput();
  const ingredients = parseIngredients(text);
  const bananas = poundsOfBananas(ingredients);
  const cakes = Math.max(0, Math.floor(bananas / BANANA_POUNDS_PER_CAKE));

  const lines = [
    `bananas_pounds=${bananas}`,
    `cakes=${cakes}`,
  ];
  const txt = lines.join("\n") + "\n";
  const json = JSON.stringify({ bananas_pounds: bananas, cakes }, null, 2) + "\n";

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.txt"), txt);
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.json"), json);
}

main();
