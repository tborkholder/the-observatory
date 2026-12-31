import { writeSync } from 'node:fs';
import { active } from './fixture.mjs';

const { begin, lab, a, b } = await active();
const activate = begin(b, a);
writeSync(1, lab);
if (process.argv[2] === 'before') process.exit(72);
await activate(() => process.exit(73));
