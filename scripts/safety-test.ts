import { isSafeText, visibleText } from '../lib/safety.js';
const ok = ['Hello, video', 'Free forever', 'Ship it', 'HTML to PNG, GIF, MP4', 'Essex', 'Penistone', 'Cockburn', 'peacock', 'assassin', 'Scunthorpe', 'class assignment', 'analysis', 'bombastic', 'pass the salt', 'Sussex coast', 'therapist', 'Matsushita', 'Aurora Free Drift', 'cocktail'];
const bad = ['porn', 'P0RN', 's.e.x', 's e x', 'n u d e', 'fuuuuck', 'sh1t', 'XXX', 'nsfw content', 'kill yourself', 'N@ked', 'nudes here', 'hentai', 'b0mb'];
let fail = 0;
for (const s of ok) if (!isSafeText(s)) { console.log('FALSE POSITIVE:', s); fail++; }
for (const s of bad) if (isSafeText(s)) { console.log('MISSED:', s); fail++; }
console.log('visibleText:', JSON.stringify(visibleText("<div class='s'><style>.x{}</style><b>Hi</b> &amp; bye</div>")));
console.log(fail ? `${fail} problem(s)` : `all ${ok.length + bad.length} cases pass (${ok.length} safe, ${bad.length} blocked)`);
