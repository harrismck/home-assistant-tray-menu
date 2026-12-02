// this element does 100% exist
// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
const container = window.document.getElementById('app')!;

export function sendHeight() {
  const height = container.offsetHeight;

  // Ignore transient 0 heights (e.g. a frame where nothing is mounted) so the
  // panel never collapses to an invisible sliver.
  if (height > 0) {
    window.electronAPI.sendHeight(height);
  }
}

export function registerSendHeightCallback() {
  // Respond to the main process asking for the height (sent when the panel is
  // opened).
  window.electronAPI.registerHeightRequestCallback(() => {
    sendHeight();
  });

  // Also push the height automatically whenever the content size changes.
  // The tray content suspends to a short "Loading" fallback whenever a query
  // refetches (e.g. on window focus), and without this observer the window
  // would latch that tiny height on a click and never grow back, leaving the
  // panel effectively invisible until the app is restarted
  //
  // Coalesce bursts (the observer can fire several times as content settles)
  // into a single update per frame so the window doesn't flicker on open.
  let scheduled = false;
  const observer = new ResizeObserver(() => {
    if (scheduled) {
      return;
    }
    scheduled = true;
    window.requestAnimationFrame(() => {
      scheduled = false;
      sendHeight();
    });
  });
  observer.observe(container);
}
