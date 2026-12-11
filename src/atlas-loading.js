// Keep interactions available even when a map or a decorative preview stalls.
// The asset can still finish loading and paint after the transition is over.
export async function waitForAtlasArtwork(loading, timeoutMs = 1200) {
  let timeout;
  try {
    return await Promise.race([
      Promise.resolve(loading).then(() => true, () => false),
      new Promise(resolve => { timeout = setTimeout(() => resolve(false), timeoutMs); }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}
