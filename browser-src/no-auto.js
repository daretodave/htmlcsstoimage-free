// Imported before Sumi's wrapper: its own <img data-sumi> auto-hydration must not run inside this bundle (hcf has its own).
export const prev = globalThis.SUMI_NO_AUTO;
globalThis.SUMI_NO_AUTO = true;
