// Edge Dynamic Open Graph & Twitter Card Rewriting for WoWCosmos Game Challenge & Variant Links
// Handles /boss-quiz/?challenge=... (and ?variant=...) plus /wowguesser/?challenge=...

const CANONICAL_ORIGIN = 'https://wowcosmos.com';

export const BOSS_QUIZ_PAGE_RE = /^(\/(?:fr|es|de|it))?\/boss-quiz(?:\/(?:index\.html)?)?$/;
export const BOSS_QUIZ_PARTY_PAGE_RE = /^(\/(?:fr|es|de|it))?\/boss-quiz\/party(?:\/(?:index\.html)?)?$/;
export const WOWGUESSER_PAGE_RE = /^(\/(?:fr|es|de|it))?\/wowguesser(?:\/(?:index\.html)?)?$/;

const BOSS_VARIANTS = {
  'raid-boss': {
    title: "Who's That Raid Boss?!",
    shortLabel: 'Raid Boss',
    catchphrase: "GOTTA WIPE 'EM ALL!",
    description: 'Guess 439 iconic World of Warcraft Raid Bosses from live 3D silhouettes across all 66 raids from Molten Core to Midnight.',
  },
  'world-boss': {
    title: "Who's That World Boss?!",
    shortLabel: 'World Boss',
    catchphrase: 'A WILD BOSS APPEARED!',
    description: 'Guess 80+ colossal roaming World Bosses from live 3D silhouettes — from Azuregos & Fel Reaver to Sha of Anger & Oondasta.',
  },
  hero: {
    title: "Who's That Hero?!",
    shortLabel: 'Hero',
    catchphrase: 'I CHOOSE YOU, CHAMPION!',
    description: 'Guess 100+ legendary Warcraft heroes, Aspects, Titans & villains from live 3D silhouettes across every era.',
  },
  'battle-pet': {
    title: "Who's That Battle Pet?!",
    shortLabel: 'Battle Pet',
    catchphrase: "GOTTA CAGE 'EM ALL!",
    description: 'Guess nearly 3,000 live 3D World of Warcraft Battle Pets from pitch-black silhouettes — from Murky & Pepe to obscure critters!',
  },
};

const BOSS_DIFFICULTIES = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  insane: 'Insane',
};

const BOSS_MODE_LABELS = Object.freeze({ endless: 'Endless Survival', ranked: 'Ranked 10-Round' });

const WG_DIFFICULTIES = {
  casual: 'Casual',
  normal: 'Normal',
  mythic: 'Mythic',
};

const WG_POOLS = {
  all: 'All of Azeroth',
  classic: 'Eastern Kingdoms & Kalimdor',
  outland: 'Outland & Draenor',
  northrend: 'Northrend',
  pandaria: 'Pandaria',
  'broken-isles': 'Broken Isles & Argus',
  bfa: 'Kul Tiras & Zandalar',
  shadowlands: 'Shadowlands',
  dragonflight: 'Dragon Isles',
  'khaz-algar': 'Khaz Algar & Midnight',
  capitals: 'Capitals & Landmarks',
};

function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function decodeBase64UrlJson(token) {
  if (!token || typeof token !== 'string' || token.length > 1024) return null;
  try {
    const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    let jsonStr;
    if (typeof atob === 'function' && typeof TextDecoder === 'function') {
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      jsonStr = new TextDecoder().decode(bytes);
    } else {
      jsonStr = Buffer.from(padded, 'base64').toString('utf8');
    }
    const parsed = JSON.parse(jsonStr);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function replaceMetaTag(html, regex, replacement) {
  return regex.test(html) ? html.replace(regex, () => replacement) : html;
}

/**
 * Resolves dynamic OG/Twitter metadata for `/boss-quiz/` or `/wowguesser/`
 * when a `?challenge=` or `?variant=` parameter is present.
 * Returns null when the default static metadata should be served untouched.
 */
export function resolveGameShareOgMeta(url, origin = CANONICAL_ORIGIN) {
  const parsed = url instanceof URL ? url : new URL(String(url), origin);
  const bossPartyMatch = BOSS_QUIZ_PARTY_PAGE_RE.exec(parsed.pathname);
  const bossMatch = !bossPartyMatch ? BOSS_QUIZ_PAGE_RE.exec(parsed.pathname) : null;
  const wgMatch = !bossPartyMatch && !bossMatch ? WOWGUESSER_PAGE_RE.exec(parsed.pathname) : null;
  if (!bossPartyMatch && !bossMatch && !wgMatch) return null;

  const localePrefix = (bossPartyMatch?.[1] || bossMatch?.[1] || wgMatch?.[1] || '');

  if (bossPartyMatch) {
    const rawCode = (parsed.searchParams.get('code') || parsed.searchParams.get('party') || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    if (!rawCode || rawCode.length < 4) return null;
    const title = `Join Party ${rawCode} · Who's That Raid Boss?! Live Multiplayer · WoWCosmos`;
    const description = `Enter room code ${rawCode} to battle friends, guildies, or chat in live 3D Warcraft silhouette trivia with Gold/Silver/Bronze podiums & hilarious party awards!`;
    const shareUrl = `${origin}${localePrefix}/boss-quiz/party/?code=${encodeURIComponent(rawCode)}`;
    return { game: 'boss-quiz-party', title, description, shareUrl };
  }

  if (bossMatch) {
    const token = parsed.searchParams.get('challenge');
    const rawVariant = parsed.searchParams.get('variant');

    if (token) {
      const raw = decodeBase64UrlJson(token);
      if (!raw || !Number.isFinite(Number(raw.s))) return null;

      const vKey = Object.hasOwn(BOSS_VARIANTS, raw.vr) ? raw.vr : 'raid-boss';
      const variant = BOSS_VARIANTS[vKey];
      const diffLabel = BOSS_DIFFICULTIES[raw.d] || 'Medium';
      const modeLabel = raw.m === 'daily'
        ? (Number.isFinite(Number(raw.dn)) && Number(raw.dn) > 0 ? `Daily #${Math.round(Number(raw.dn))}` : 'Daily Challenge')
        : (raw.m === 'endless' ? BOSS_MODE_LABELS.endless : BOSS_MODE_LABELS.ranked);

      const rivalName = typeof raw.rn === 'string' && raw.rn.trim()
        ? raw.rn.trim().slice(0, 28)
        : '';
      const hasScore = raw.rs != null && Number.isFinite(Number(raw.rs));
      const score = hasScore ? Math.round(Number(raw.rs)) : null;
      const hasMax = raw.rm != null && Number.isFinite(Number(raw.rm)) && Number(raw.rm) > 0;
      const maxScore = hasMax ? Math.round(Number(raw.rm)) : null;
      const rank = typeof raw.rr === 'string' && raw.rr.trim() ? raw.rr.trim().slice(0, 32) : '';
      const accuracy = raw.ra != null && Number.isFinite(Number(raw.ra))
        ? Math.max(0, Math.min(100, Math.round(Number(raw.ra))))
        : null;
      const streak = raw.rk != null && Number.isFinite(Number(raw.rk)) && Number(raw.rk) > 0
        ? Math.min(999, Math.round(Number(raw.rk)))
        : null;
      const grid = typeof raw.rg === 'string' && /^[FGR]+$/.test(raw.rg)
        ? raw.rg.slice(0, 12).split('').map((c) => (c === 'F' ? '⚡' : c === 'G' ? '🟩' : '🟥')).join('')
        : '';

      const scoreText = hasScore
        ? (hasMax ? `${score.toLocaleString('en-US')} / ${maxScore.toLocaleString('en-US')}` : `${score.toLocaleString('en-US')} pts`)
        : '';

      const title = hasScore
        ? `${rivalName || 'A WoWCosmos Champion'} scored ${scoreText} in ${variant.title} (${diffLabel}) · WoWCosmos`
        : `${rivalName ? `${rivalName} challenged you to` : 'Challenge:'} ${variant.title} (${modeLabel} · ${diffLabel}) · WoWCosmos`;

      const descParts = [];
      if (rank) descParts.push(rank);
      descParts.push(`${modeLabel} · ${diffLabel}`);
      if (accuracy != null) descParts.push(`${accuracy}% accuracy`);
      if (streak != null) descParts.push(`🔥 ${streak}x streak`);
      if (grid) descParts.push(grid);

      const cta = rivalName
        ? `Can you beat ${rivalName}'s 3D silhouettes on WoWCosmos?`
        : 'Can you beat these 3D silhouettes on WoWCosmos?';
      const description = `${descParts.join(' · ')} — ${cta}`;

      const shareUrl = `${origin}${localePrefix}/boss-quiz/?challenge=${encodeURIComponent(token)}`;
      return { game: 'boss-quiz', title, description, shareUrl };
    }

    if (rawVariant && Object.hasOwn(BOSS_VARIANTS, rawVariant)) {
      const variant = BOSS_VARIANTS[rawVariant];
      const title = `${variant.title} · Live 3D Silhouette Quiz · WoWCosmos`;
      const description = `${variant.catchphrase} ${variant.description}`;
      const shareUrl = `${origin}${localePrefix}/boss-quiz/?variant=${encodeURIComponent(rawVariant)}`;
      return { game: 'boss-quiz', title, description, shareUrl };
    }

    return null;
  }

  // WoWGuesser ?challenge=...
  const token = parsed.searchParams.get('challenge');
  if (!token) return null;
  const raw = decodeBase64UrlJson(token);
  if (!raw || !Number.isFinite(Number(raw.s))) return null;

  const diffLabel = WG_DIFFICULTIES[raw.d] || 'Normal';
  const poolLabel = WG_POOLS[raw.p] || 'All of Azeroth';
  const rivalName = typeof raw.rn === 'string' && raw.rn.trim() ? raw.rn.trim().slice(0, 32) : '';
  const hasScore = raw.rs != null && Number.isFinite(Number(raw.rs));
  const score = hasScore ? Number(raw.rs).toFixed(2) : '';
  const hasMax = raw.rm != null && Number.isFinite(Number(raw.rm)) && Number(raw.rm) > 0;
  const maxScore = hasMax ? Number(raw.rm).toFixed(2) : '';
  const scoreText = hasScore ? (hasMax ? `${score} / ${maxScore}` : score) : '';

  const title = hasScore
    ? `${rivalName || 'An Azeroth Explorer'} scored ${scoreText} in WoWGuesser (${diffLabel}) · WoWCosmos`
    : `${rivalName ? `${rivalName} challenged you to` : 'Challenge:'} WoWGuesser (${diffLabel} · ${poolLabel}) · WoWCosmos`;

  const modeLabel = raw.m === 'streak' ? 'Streak Survival' : raw.m === 'daily' ? 'Daily Challenge' : 'Classic Expedition';
  const description = hasScore
    ? `${modeLabel} · ${diffLabel} · ${poolLabel} — Play the same 360° expedition seed and beat ${rivalName ? `${rivalName}'s` : 'this'} score on WoWCosmos!`
    : `${modeLabel} · ${diffLabel} · ${poolLabel} — Play this 360° Azeroth expedition on WoWCosmos!`;

  const shareUrl = `${origin}${localePrefix}/wowguesser/?challenge=${encodeURIComponent(token)}`;
  return { game: 'wowguesser', title, description, shareUrl };
}

/**
 * Rewrites `<title>`, `<meta name="description">`, Open Graph, and Twitter Card
 * tags for a shared game challenge or variant URL, preserving `<link rel="canonical">`.
 */
export function rewriteGameShareOgHtml(html, meta) {
  if (!html || !meta) return html;
  const safeTitle = escapeAttr(meta.title);
  const safeDesc = escapeAttr(meta.description);
  const safeUrl = escapeAttr(meta.shareUrl);

  let out = html;
  out = replaceMetaTag(out, /<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`);
  out = replaceMetaTag(out, /<meta\s+name="description"\s+content="[^"]*">/i, `<meta name="description" content="${safeDesc}">`);
  out = replaceMetaTag(out, /<meta\s+property="og:title"\s+content="[^"]*">/i, `<meta property="og:title" content="${safeTitle}">`);
  out = replaceMetaTag(out, /<meta\s+property="og:description"\s+content="[^"]*">/i, `<meta property="og:description" content="${safeDesc}">`);
  out = replaceMetaTag(out, /<meta\s+property="og:url"\s+content="[^"]*">/i, `<meta property="og:url" content="${safeUrl}">`);
  out = replaceMetaTag(out, /<meta\s+name="twitter:title"\s+content="[^"]*">/i, `<meta name="twitter:title" content="${safeTitle}">`);
  out = replaceMetaTag(out, /<meta\s+name="twitter:description"\s+content="[^"]*">/i, `<meta name="twitter:description" content="${safeDesc}">`);
  return out;
}
