#!/usr/bin/env node
// One Pound, One Perfect Banana Cake
// Deterministic recipe solver: node /bot/main.ts
// Reads /input (or MAKEFUN_INPUT_DIR), writes /output. No args, no network.

import * as fs from "node:fs";
import * as path from "node:path";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = "/output";

function readInput(): string {
  try {
    if (fs.existsSync(INPUT_DIR)) {
      const entries = fs.readdirSync(INPUT_DIR);
      if (entries.length > 0) {
        const file = path.join(INPUT_DIR, entries[0]);
        if (fs.statSync(file).isFile()) return fs.readFileSync(file, "utf8");
      }
    }
  } catch {}
  return "";
}

function parse(text: string): number[] {
  const nums: number[] = [];
  const re = /-?\d+(?:\.\d+)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) nums.push(parseFloat(m[0]));
  return nums;
}

// Classic banana-bread style bake: 3 ripe bananas, 1 cup butter,
// 3/4 cup sugar, 2 eggs, 1 tsp vanilla, 2 cups flour, 1 tsp baking soda.
const RECIPE: Record<string, number> = {
  banana: 3,
  butter: 1,
  sugar: 0.75,
  egg: 2,
  vanilla: 1,
  flour: 2,
  "baking soda": 1,
};

function solve(pantry: number[]): string {
  const keys = Object.keys(RECIPE);
  const ratios = keys.map((k) => RECIPE[k]);
  let best = 0;
  for (const r of ratios) {
    if (r > 0) {
      const c = Math.min(...pantry.map((p, i) => (ratios[i] > 0 ? p / ratios[i] : Infinity)));
      if (c > best) best = c;
    }
  }
  const cakes = Math.floor(best);
  const lines = keys.map((k, i) => `${k}: ${(RECIPE[k] * cakes).toFixed(2)}`);
  return `cakes: ${cakes}\n${lines.join("\n")}`;
}

function main(): void {
  const text = readInput();
  const pantry = parse(text);
  const result = solve(pantry);

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.txt"), result + "\n");
  fs.writeFileSync(path.join(OUTPUT_DIR, "result.json"), JSON.stringify({ recipe: RECIPE, cakes: parseInt(result.match(/cakes: (\d+)/)?.[1] ?? "0", 10) }, null, 2) + "\n");
}

main();
