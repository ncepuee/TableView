import { build, context } from 'esbuild';

const watch = process.argv.includes('--watch');
const config = {
  entryPoints: ['src/main.ts'], outfile: 'main.js', bundle: true,
  format: 'cjs', target: 'es2022', platform: 'browser',
  external: ['obsidian', '@codemirror/*'],
  sourcemap: watch ? 'inline' : false,
  logLevel: 'info'
};
if (watch) await (await context(config)).watch();
else await build(config);
