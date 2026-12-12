// Runs inside the video players, before the page's own scripts.
(() => {
  const opensNewTab = (a) => {
    const target = (a.getAttribute("target") || "").toLowerCase();
    return !!a.href && target !== "" && !["_self", "_parent", "_top"].includes(target);
  };

  // 1) window.open: open nothing, but return a window-like object so the
  //    player does not fail and stop the video.
  const fakeOpen = function open() {
    return {
      closed: false, opener: null, document: null,
      location: { href: "about:blank", replace() {}, assign() {} },
      focus() {}, blur() {}, close() { this.closed = true; },
      moveTo() {}, resizeTo() {}, postMessage() {},
    };
  };
  fakeOpen.toString = () => "function open() { [native code] }";
  window.open = fakeOpen;

  // 2) Hidden links clicked from code (used by abyssplayer).
  const realClick = HTMLElement.prototype.click;
  HTMLElement.prototype.click = function click() {
    if (this instanceof HTMLAnchorElement && opensNewTab(this)) return;
    return realClick.call(this);
  };
  const realDispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function dispatchEvent(event) {
    if (event?.type === "click" && this instanceof HTMLAnchorElement && opensNewTab(this)) {
      return false;
    }
    return realDispatch.call(this, event);
  };

  // 3) Real links placed over the video.
  const stopLink = (event) => {
    const link = event.composedPath().find((el) => el instanceof HTMLAnchorElement);
    if (link && opensNewTab(link)) event.preventDefault();
  };
  window.addEventListener("click", stopLink, true);
  window.addEventListener("auxclick", stopLink, true);

  // 4) abyssplayer expects one click per ad. The ads are blocked, so run the
  //    remaining steps and let the video start on the first click.
  if (/(^|\.)(abyssplayer\.com|abyss\.to)$/.test(location.hostname)) {
    window.addEventListener("click", (event) => {
      const overlay = event.target instanceof Element && event.target.closest("#overlay");
      if (!overlay) return;
      setTimeout(() => {
        for (let i = 0; i < 5 && overlay.isConnected && overlay.onclick; i++) {
          overlay.onclick();
        }
      }, 0);
    }, true);
  }
})();
