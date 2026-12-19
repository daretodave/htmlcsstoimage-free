import { prev } from './no-auto.js';
if (prev === undefined) delete globalThis.SUMI_NO_AUTO; else globalThis.SUMI_NO_AUTO = prev;
