// The 50 first-party example Workers (handle "hcf"). One file per family, each a typed array so a reviewer can read them straight through.
import type { ExampleWorker } from './types.js';
import { STAT_WORKERS } from './workers/stat.js';
import { SOCIAL_WORKERS } from './workers/social.js';
import { BADGE_WORKERS } from './workers/badge.js';
import { DATAVIZ_WORKERS } from './workers/dataviz.js';
import { ANIMATED_WORKERS } from './workers/animated.js';
import { FETCH_WORKERS } from './workers/fetch.js';
import { CLAUDE_WORKERS } from './workers/claude.js';

export const EXAMPLE_WORKERS: ExampleWorker[] = [...STAT_WORKERS, ...SOCIAL_WORKERS, ...BADGE_WORKERS, ...DATAVIZ_WORKERS, ...ANIMATED_WORKERS, ...FETCH_WORKERS, ...CLAUDE_WORKERS];
