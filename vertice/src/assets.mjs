// Track only the four shared atlases. Resolve on error so a missing optional
// texture cannot leave the garage waiting forever.
const pending = [];
export function loadImage(image, path, onReady) {
  pending.push(
    new Promise((resolve) => {
      image.addEventListener(
        "load",
        () => {
          try {
            onReady();
          } finally {
            resolve();
          }
        },
        { once: true },
      );
      image.addEventListener("error", resolve, { once: true });
      image.src = new URL(path, import.meta.url);
    }),
  );
}
export function ready() {
  return Promise.all(pending);
}
