// Curated Borderlands-style 3D Splash Pose, Camera Framing, Typography, Theme & Tagline Registry.
// Kept separate from auto-generated R2 manifests so remote manifest refreshes never clobber curated framing.
//
// Fields per entry:
//   clip:          Preferred animation clip name ('Roar', 'Attack', 'Cast', 'Ready', 'Stand')
//   time:          Exact freeze timestamp in seconds (clamped to clip duration at runtime)
//   yaw:           Camera horizontal orbit angle in degrees (0 = dead front, + = camera right, - = camera left)
//   pitch:         Camera elevation in degrees (- = dramatic low angle looking up, + = elevated)
//   focus:         'hero-upper' | 'portrait' | 'full-action' | 'colossal' | 'wide-profile'
//   side:          'left' | 'right' (where the 3D subject stands; Borderlands title card occupies the opposite side)
//   zoom:          Framing zoom multiplier (1.0 = exact safe fit, >1 tighter hero punch-in, <1 wider breathing room)
//   yBias:         Vertical framing shift fraction of posed height (+ shifts framing higher for extra headroom)
//   roll:          Subtle Borderlands comic Dutch tilt in degrees (-3.5 to +3.5)
//   theme:         Visual theme ID from src/splash-themes.js
//   font:          Display font preset ('anton' | 'bangers' | 'cinzel' | 'metal' | 'tech' | 'marker')
//   tagline:       Punchy Borderlands-style one-liner subtitle
//   titleOverride: Optional punchier display name (original full name moves to stamp/kicker)
//   kickerOverride: Optional custom comic kicker tag

export const SHOWCASE_SPLASH_CURATED = {};

export const BOSS_SPLASH_CURATED = {};

export function getCuratedSplash(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const canonical = entry.canonicalSlug ? String(entry.canonicalSlug).trim().toLowerCase() : '';
  if (canonical && SHOWCASE_SPLASH_CURATED[canonical]) {
    return SHOWCASE_SPLASH_CURATED[canonical];
  }
  const slug = entry.slug ? String(entry.slug).trim().toLowerCase() : '';
  if (slug && SHOWCASE_SPLASH_CURATED[slug]) {
    return SHOWCASE_SPLASH_CURATED[slug];
  }
  const bossId = entry.bossId != null ? String(entry.bossId) : (entry.id != null ? String(entry.id) : '');
  if (bossId && BOSS_SPLASH_CURATED[bossId]) {
    return BOSS_SPLASH_CURATED[bossId];
  }
  return null;
}
