// Importing this package makes @davidkit/hcf able to render MP4 / WebM.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
process.env.FFMPEG_PATH ||= ffmpegPath;
