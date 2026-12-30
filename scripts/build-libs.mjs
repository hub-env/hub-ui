#!/usr/bin/env node
/**
 * build-libs — builds every package, or the ones you name together with the siblings they compile against.
 *
 * Run: `npm run build` or `npm run build badges modal`. The React packages are `react/badges`, `react/modal`…
 */
import { build, buildOrder, runAll, selectedPackages } from './packages.mjs';

runAll(buildOrder(selectedPackages()), build, 'built');
