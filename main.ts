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

// Recipe: one cake needs these amounts (in grams / millilitres).
const RECIPE: Record<string, number> = {
  banana: 300,
  flour: 250,
  sugar: 150,
  butter: 100,
  egg: 50,
  milk: 120,
};

// Unit tables: everything is normalised to grams (mass) or millilitres
// (volume). Tables are small and complete on purpose: no third-party data.
const MASS_TO_GRAM: Record<string, number> = {
  g: 1,
  kg: 1000,
  mg: 0.001,
  oz: 28.3495,
  lb: 453.592,
};

const VOLUME_TO_ML: Record<string, number> = {
  ml: 1,
  l: 1000,
  tsp: 4.92892,
  tbsp: 14.7868,
  cup: 236.588,
};

// Ingredients that are measured by volume rather than mass.
const VOLUME_INGREDIENTS = new Set(["milk"]);

function parseAmount(line: string): { name: string; value: number; unit: string } | null {
  const m = line.trim().match(/^([A-Za-z ]+?)\s+([0-9]+(?:\.[0-9]+)?)\s*([A-Za-z]+)$/);
  if (!m) return null;
  const name = m[1].trim().toLowerCase();
  const value = parseFloat(m[2]);
  const unit = m[3].toLowerCase();
  return { name, value, unit };
}

function normalise(ingredient: string, value: number, unit: string): number {
  if (VOLUME_INGREDIENTS.has(ingredient)) {
    const factor = VOLUME_TO_ML[unit];
    if (factor === undefined) return 0;
    return value * factor;
  }
  const factor = MASS_TO_GRAM[unit];
  if (factor === undefined) return 0;
  return value * factor;
}

function readInput(): string[] {
  const file = path.join(INPUT_DIR, "ingredients.txt");
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8").split("\n");
  const fallback = path.join(INPUT_DIR, "input.txt");
  if (fs.existsSync(fallback)) return fs.readFileSync(fallback, "utf8").split("\n");
  return [];
}

function solve(lines: string[]): number {
  const have: Record<string, number> = {};
  for (const line of lines) {
    const parsed = parseAmount(line);
    if (!parsed) continue;
    const amount = normalise(parsed.name, parsed.value, parsed.unit);
    if (!(parsed.name in have)) have[parsed.name] = 0;
    have[parsed.name] += amount;
  }

  let cakes = Infinity;
  for (const [ingredient, need] of Object.entries(RECIPE)) {
    const available = have[ingredient] ?? 0;
    if (available <= 0) return 0;
    cakes = Math.min(cakes, Math.floor(available / need));
  }
  return cakes === Infinity ? 0 : cakes;
}

function main(): void {
  const lines = readInput();
  const cakes = solve(lines);
  const text = `${cakes}\n`;

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.txt"), text);
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.json"), JSON.stringify({ cakes }) + "\n");
}

main();
// revised in build pass 2: tightened output
