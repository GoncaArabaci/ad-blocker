// Removes ad data from YouTube's video responses before the player reads it.
(() => {
  const AD_KEYS = ["adPlacements", "playerAds", "adSlots", "adBreakHeartbeatParams"];

  function prune(data) {
    if (!data || typeof data !== "object") return data;
    const items = Array.isArray(data) ? data : [data];
    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      for (const target of [item, item.playerResponse]) {
        if (!target || typeof target !== "object") continue;
        for (const key of AD_KEYS) if (key in target) delete target[key];
      }
    }
    return data;
  }

  // Data embedded in the first page load
  let initial = window.ytInitialPlayerResponse;
  Object.defineProperty(window, "ytInitialPlayerResponse", {
    configurable: true,
    enumerable: true,
    get: () => initial,
    set: (value) => { initial = prune(value); },
  });

  // Data fetched for later videos
  JSON.parse = new Proxy(JSON.parse, {
    apply: (fn, self, args) => prune(Reflect.apply(fn, self, args)),
  });
  Response.prototype.json = new Proxy(Response.prototype.json, {
    apply: (fn, self, args) => Reflect.apply(fn, self, args).then(prune),
  });
})();
