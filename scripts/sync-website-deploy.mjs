import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'public', 'site');
const destDir = path.join(rootDir, 'deploy', 'qrinova-website', 'public');
const widgetEntry = path.join(rootDir, 'scripts', 'qrinova-robot-widget-entry.ts');
const widgetOut = path.join(srcDir, 'assets', 'qrinova-robot-3d.js');

if (!fs.existsSync(srcDir)) {
  console.error('Source website directory not found:', srcDir);
  process.exit(1);
}

await esbuild.build({
  entryPoints: [widgetEntry],
  outfile: widgetOut,
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  legalComments: 'none',
});

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });
fs.cpSync(srcDir, destDir, { recursive: true });

const files = fs.readdirSync(destDir);
const assets = fs.existsSync(path.join(destDir, 'assets'))
  ? fs.readdirSync(path.join(destDir, 'assets'))
  : [];

console.log(
  `Bundled 3D Qrinova robot widget (${Math.round(fs.statSync(widgetOut).size / 1024)} KB) & synced website to ${destDir} (${files.length} entries, ${assets.length} assets).`,
);
