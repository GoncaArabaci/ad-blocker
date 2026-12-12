// Fallback: if a video ad still starts, mute it and jump to its end.
(() => {
  const SKIP = ".ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern";
  let mutedByUs = false;

  function check() {
    const player = document.querySelector(".html5-video-player");
    const video = player?.querySelector("video");
    if (!video) return;

    if (player.classList.contains("ad-showing")) {
      if (!video.muted) {
        video.muted = true;
        mutedByUs = true;
      }
      player.querySelector(SKIP)?.click();
      if (Number.isFinite(video.duration) && video.currentTime < video.duration - 0.2) {
        video.currentTime = video.duration - 0.1;
      }
    } else if (mutedByUs) {
      video.muted = false;
      mutedByUs = false;
    }
  }

  setInterval(check, 300);
})();
