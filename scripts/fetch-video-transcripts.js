#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { creatorById, loreVideos, youtubeWatchUrl } from '../src/lore-videos.js';

const execFileAsync = promisify(execFile);

const projectRoot = new URL('../', import.meta.url);
const defaultOutDir = resolve(new URL('data/video-transcripts', projectRoot).pathname);

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function parseTimestamp(ts) {
  const parts = ts.trim().split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return 0;
}

function parseVtt(raw) {
  const hasInlineTimings = /<\d{2}:\d{2}:\d{2}\.\d{3}>/.test(raw);
  const blocks = raw.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const rawCues = [];

  for (const block of blocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex(l => l.includes('-->'));
    if (timeIdx < 0) continue;

    const timeLine = lines[timeIdx];
    const match = /((?:\d{2}:)?\d{2}:\d{2}\.\d{3})\s+-->\s+((?:\d{2}:)?\d{2}:\d{2}\.\d{3})/.exec(timeLine);
    if (!match) continue;

    const start = parseTimestamp(match[1]);
    const end = parseTimestamp(match[2]);
    const textLines = lines
      .slice(timeIdx + 1)
      .map(line => decodeEntities(line.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim())
      .filter(Boolean);

    if (!textLines.length) continue;
    rawCues.push({ start, end, lines: textLines });
  }

  // Deduplicate rolling YouTube auto-caption cues where consecutive cues repeat lines.
  const segments = [];
  let prevLines = [];
  for (const cue of rawCues) {
    const newLines = [];
    for (const line of cue.lines) {
      if (prevLines.includes(line)) continue;
      // Also skip if line is a prefix/duplicate of the immediately preceding emitted text
      const lastSeg = segments.at(-1);
      if (lastSeg && lastSeg.text === line) continue;
      newLines.push(line);
    }
    prevLines = cue.lines;
    if (!newLines.length) continue;

    const text = newLines.join(' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;

    const lastSeg = segments.at(-1);
    if (lastSeg && text.startsWith(lastSeg.text) && cue.start - lastSeg.start < 5) {
      lastSeg.text = text;
      lastSeg.end = cue.end;
    } else if (lastSeg && lastSeg.text.endsWith(text)) {
      continue;
    } else {
      segments.push({
        start: Number(cue.start.toFixed(2)),
        end: Number(cue.end.toFixed(2)),
        text,
      });
    }
  }

  // Build readable flowing text (grouping into ~600-char paragraphs on pauses or length)
  const paragraphs = [];
  let current = [];
  let currentLen = 0;
  let lastEnd = 0;

  for (const seg of segments) {
    const gap = seg.start - lastEnd;
    if (current.length && (gap >= 3.5 || currentLen >= 550)) {
      paragraphs.push(current.join(' '));
      current = [];
      currentLen = 0;
    }
    current.push(seg.text);
    currentLen += seg.text.length + 1;
    lastEnd = seg.end;
  }
  if (current.length) paragraphs.push(current.join(' '));

  const fullText = paragraphs.join('\n\n').replace(/[ \t]+/g, ' ').trim();
  const words = fullText ? fullText.split(/\s+/).filter(Boolean).length : 0;
  const durationSeconds = segments.length ? Math.round(segments.at(-1).end) : 0;

  return {
    source: hasInlineTimings ? 'auto' : 'manual',
    wordCount: words,
    charCount: fullText.length,
    durationSeconds,
    segmentCount: segments.length,
    text: fullText,
    segments,
  };
}

async function fetchTranscriptForVideo(video) {
  const workDir = await mkdtemp(join(tmpdir(), `wowcosmos-sub-${video.id}-`));
  try {
    const url = youtubeWatchUrl(video.id);
    const outTpl = join(workDir, '%(id)s.%(ext)s');

    // Try manual English subtitles first, then single-language auto-captions (avoids YouTube 429 on multi-lang).
    const attempts = [
      { flag: '--write-subs', lang: 'en', kind: 'manual' },
      { flag: '--write-subs', lang: 'en-US', kind: 'manual' },
      { flag: '--write-subs', lang: 'en-GB', kind: 'manual' },
      { flag: '--write-auto-subs', lang: 'en-orig', kind: 'auto' },
      { flag: '--write-auto-subs', lang: 'en', kind: 'auto' },
    ];

    let chosenSource = null;
    for (const attempt of attempts) {
      try {
        await execFileAsync(
          'yt-dlp',
          [
            '--no-update',
            '--skip-download',
            attempt.flag,
            '--sub-format', 'vtt',
            '--sub-lang', attempt.lang,
            '-o', outTpl,
            url,
          ],
          { timeout: 45000, maxBuffer: 10 * 1024 * 1024 },
        );
        const files = (await readdir(workDir)).filter(f => f.endsWith('.vtt'));
        if (files.length) {
          chosenSource = attempt.kind;
          break;
        }
      } catch {
        // Try next subtitle track option
      }
    }

    const vttFiles = (await readdir(workDir)).filter(f => f.endsWith('.vtt')).sort();
    if (!vttFiles.length) {
      return { ok: false, error: 'No English subtitles or auto-captions available.' };
    }

    const chosen = vttFiles.find(f => f.endsWith('.en.vtt')) || vttFiles[0];
    const rawVtt = await readFile(join(workDir, chosen), 'utf8');
    const parsed = parseVtt(rawVtt);
    if (!parsed.text) {
      return { ok: false, error: 'Subtitle file was empty after parsing.' };
    }

    return {
      ok: true,
      langFile: chosen,
      source: chosenSource || parsed.source,
      ...parsed,
    };
  } catch (err) {
    const stderr = (err.stderr || err.message || String(err)).trim().split('\n').slice(-2).join(' | ');
    return { ok: false, error: stderr.slice(0, 260) };
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const force = args.has('--force');
  const idArg = [...args].find(a => a.startsWith('--id='));
  const concArg = [...args].find(a => a.startsWith('--concurrency='));
  const outArg = [...args].find(a => a.startsWith('--out='));

  const onlyId = idArg ? idArg.slice('--id='.length) : null;
  const concurrency = Math.max(1, Math.min(6, Number(concArg?.slice('--concurrency='.length)) || 4));
  const outDir = outArg ? resolve(outArg.slice('--out='.length)) : defaultOutDir;

  await mkdir(outDir, { recursive: true });

  const targets = onlyId ? loreVideos.filter(v => v.id === onlyId) : loreVideos;
  if (onlyId && !targets.length) {
    throw new Error(`No video with id "${onlyId}" found in src/lore-videos.js`);
  }

  let indexEntries = [];
  const indexPath = join(outDir, 'index.json');
  let existingIndexById = new Map();
  try {
    const prev = JSON.parse(await readFile(indexPath, 'utf8'));
    if (Array.isArray(prev.videos)) {
      existingIndexById = new Map(prev.videos.map(v => [v.id, v]));
    }
  } catch {
    // Fresh run
  }

  let cursor = 0;
  let fetched = 0;
  let cached = 0;
  let failed = 0;

  const results = new Array(targets.length);

  const worker = async () => {
    while (cursor < targets.length) {
      const idx = cursor++;
      const video = targets[idx];
      const creator = creatorById.get(video.creator)?.name || video.creator;
      const jsonPath = join(outDir, `${video.id}.json`);
      const txtPath = join(outDir, `${video.id}.txt`);

      if (!force) {
        try {
          const st = await stat(jsonPath);
          if (st.size > 0) {
            const existing = JSON.parse(await readFile(jsonPath, 'utf8'));
            if (existing?.text) {
              cached++;
              results[idx] = {
                id: video.id,
                title: video.title,
                creator,
                collection: video.collection,
                status: 'ok',
                source: existing.source,
                wordCount: existing.wordCount,
                durationSeconds: existing.durationSeconds,
              };
              console.log(`[cached ${idx + 1}/${targets.length}] ${video.id} (${existing.wordCount} words) — ${video.title}`);
              continue;
            }
          }
        } catch {
          // Not cached yet
        }
      }

      const res = await fetchTranscriptForVideo(video);
      if (res.ok) {
        fetched++;
        const record = {
          id: video.id,
          url: youtubeWatchUrl(video.id),
          title: video.title,
          creatorId: video.creator,
          creator,
          collection: video.collection,
          series: video.series || null,
          topics: video.topics,
          places: video.places,
          books: video.books || [],
          fetchedAt: new Date().toISOString(),
          source: res.source,
          wordCount: res.wordCount,
          charCount: res.charCount,
          durationSeconds: res.durationSeconds,
          segmentCount: res.segmentCount,
          text: res.text,
          segments: res.segments,
        };
        const txtHeader = [
          `# ${video.title}`,
          `Creator: ${creator}`,
          `URL: ${youtubeWatchUrl(video.id)}`,
          `Collection: ${video.collection} | Source: ${res.source} | Words: ${res.wordCount} | Duration: ~${Math.round(res.durationSeconds / 60)}m`,
          '',
          res.text,
          '',
        ].join('\n');

        await writeFile(jsonPath, JSON.stringify(record, null, 2) + '\n');
        await writeFile(txtPath, txtHeader);

        results[idx] = {
          id: video.id,
          title: video.title,
          creator,
          collection: video.collection,
          status: 'ok',
          source: res.source,
          wordCount: res.wordCount,
          durationSeconds: res.durationSeconds,
        };
        console.log(`[ok ${idx + 1}/${targets.length}] ${video.id} (${res.source}, ${res.wordCount} words, ~${Math.round(res.durationSeconds / 60)}m) — ${video.title}`);
      } else {
        failed++;
        results[idx] = {
          id: video.id,
          title: video.title,
          creator,
          collection: video.collection,
          status: 'error',
          error: res.error,
        };
        console.log(`[fail ${idx + 1}/${targets.length}] ${video.id} — ${video.title} :: ${res.error}`);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, targets.length) }, () => worker()));

  for (const entry of results) {
    existingIndexById.set(entry.id, entry);
  }
  indexEntries = loreVideos.map(v => existingIndexById.get(v.id)).filter(Boolean);

  const okEntries = indexEntries.filter(e => e.status === 'ok');
  const totalWords = okEntries.reduce((sum, e) => sum + (e.wordCount || 0), 0);
  const indexPayload = {
    updatedAt: new Date().toISOString(),
    totalListed: loreVideos.length,
    transcriptCount: okEntries.length,
    totalWords,
    videos: indexEntries,
  };
  await writeFile(indexPath, JSON.stringify(indexPayload, null, 2) + '\n');

  console.log(`\nDone! Fetched: ${fetched}, Cached: ${cached}, Failed: ${failed}. Total words across ${okEntries.length}/${loreVideos.length} transcripts: ${totalWords.toLocaleString()}.`);
  console.log(`Saved to: ${outDir}`);
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
