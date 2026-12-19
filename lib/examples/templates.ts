// The 50 first-party community templates (handle "hcf"). One file per family. Variables use {{name|default}}; animation uses {{t}} math.
import type { ExampleTemplate } from './types.js';
import { OG_TEMPLATES } from './templates/og.js';
import { SOCIAL_TEMPLATES } from './templates/social.js';
import { DOCUMENT_TEMPLATES } from './templates/document.js';
import { BANNER_TEMPLATES } from './templates/banner.js';
import { BADGE_TEMPLATES } from './templates/badge.js';
import { DATA_TEMPLATES } from './templates/data.js';
import { ANIMATED_TEMPLATES } from './templates/animated.js';
import { MISC_TEMPLATES } from './templates/misc.js';

export const EXAMPLE_TEMPLATES: ExampleTemplate[] = [...OG_TEMPLATES, ...SOCIAL_TEMPLATES, ...DOCUMENT_TEMPLATES, ...BANNER_TEMPLATES, ...BADGE_TEMPLATES, ...DATA_TEMPLATES, ...ANIMATED_TEMPLATES, ...MISC_TEMPLATES];
