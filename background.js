// Turns blocking on or off and closes ad tabs that get past the in-page blocker.

const DEFAULTS = { enabled: true };

// Embedded video players. Also add new ones to host_permissions in manifest.json.
const PLAYERS = ["abyssplayer.com", "abyss.to", "streamtape.com", "sibnet.ru"];
const SITE = "onepacetr.net";
// Embeds that are allowed to open new tabs.
const TRUSTED = ["google.com", "youtube.com"];
const AD_HOSTS = ["decafeligiblyhad.com", "subgumgutwise.com", "lumbarssweepup.com"];

const RULESETS = ["popup_hosts", "puhutv"];

const SCRIPTS = [
  {
    id: "onepace-players",
    matches: PLAYERS.map((h) => `*://*.${h}/*`),
    js: ["popup-blocker.js"],
    allFrames: true,
    matchOriginAsFallback: true,
    runAt: "document_start",
    world: "MAIN",
  },
  {
    id: "youtube-data",
    matches: ["*://*.youtube.com/*"],
    js: ["youtube-data.js"],
    allFrames: true,
    runAt: "document_start",
    world: "MAIN",
  },
  {
    id: "youtube-page",
    matches: ["*://*.youtube.com/*"],
    js: ["youtube-page.js"],
    css: ["youtube.css"],
    allFrames: true,
    runAt: "document_start",
  },
];

const isEnabled = async () => (await chrome.storage.local.get(DEFAULTS)).enabled;

async function applySettings() {
  const enabled = await isEnabled();
  const registered = await chrome.scripting.getRegisteredContentScripts();
  if (registered.length) {
    await chrome.scripting.unregisterContentScripts({ ids: registered.map((s) => s.id) });
  }
  if (enabled) await chrome.scripting.registerContentScripts(SCRIPTS);

  await chrome.declarativeNetRequest.updateEnabledRulesets(
    enabled ? { enableRulesetIds: RULESETS } : { disableRulesetIds: RULESETS }
  );
}

// Run changes one at a time so quick toggles do not overlap.
let queue = Promise.resolve();
function sync() {
  queue = queue.then(applySettings).catch((e) => console.error("Could not apply settings:", e));
  return queue;
}

chrome.runtime.onInstalled.addListener(sync);
chrome.runtime.onStartup.addListener(sync);
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "local") sync();
});

function hostOf(url) {
  try { return new URL(url).hostname; } catch { return ""; }
}
const inList = (host, list) => list.some((d) => host === d || host.endsWith("." + d));

async function isAdTab({ sourceTabId, sourceFrameId, url }) {
  if (inList(hostOf(url), AD_HOSTS)) return true;

  const frames = (await chrome.webNavigation.getAllFrames({ tabId: sourceTabId })) || [];
  const byId = new Map(frames.map((f) => [f.frameId, f]));

  // Frames without a host (about:blank) are judged by their parent.
  let frame = byId.get(sourceFrameId);
  while (frame && !hostOf(frame.url) && frame.parentFrameId >= 0) {
    frame = byId.get(frame.parentFrameId);
  }
  const host = frame ? hostOf(frame.url) : "";
  if (inList(host, PLAYERS)) return true;

  // The site's own links are fine; links from its embedded players are not.
  const top = byId.get(0);
  return sourceFrameId !== 0 && !!top && inList(hostOf(top.url), [SITE]) &&
    !inList(host, [SITE, ...TRUSTED]);
}

chrome.webNavigation.onCreatedNavigationTarget.addListener(async (details) => {
  try {
    if ((await isEnabled()) && (await isAdTab(details))) await chrome.tabs.remove(details.tabId);
  } catch (e) {
    console.debug("Could not check tab:", e); // it may already be closed
  }
});
