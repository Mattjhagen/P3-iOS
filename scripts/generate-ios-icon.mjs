#!/usr/bin/env node
/**
 * Generates a 1024x1024 PNG from public/logo.svg for iOS AppIcon.
 * Run: node scripts/generate-ios-icon.mjs
 * Requires: npm install sharp (devDependency)
 */
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const svgPath = path.join(repoRoot, 'public', 'logo.svg');
const outPath = path.join(
  repoRoot,
  'ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon-512@2x.png'
);

if (!fs.existsSync(svgPath)) {
  console.error('Missing public/logo.svg');
  process.exit(1);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });

sharp(svgPath)
  .resize(1024, 1024)
  .png()
  .toFile(outPath)
  .then((info) => {
    console.log('Generated:', outPath, info);
  })
  .catch((err) => {
    console.error('Error generating iOS icon:', err);
    process.exit(1);
  });
