import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  createWikiEntryFromExpertAnswer,
  createWikiEntryFromMentorSession,
  loadWikiEntryFromDirectory,
  queryWikiEntries,
  queryWikiEntriesInDirectory,
  reconcileWikiEntries,
  renderWikiEntryMarkdown,
  slugifyWikiValue,
  upsertWikiEntryInDirectory,
} from '../src/index.ts';

const testDir = path.dirname(fileURLToPath(import.meta.url));

test('renders a wiki snapshot from an expert answer', async () => {
  const entry = createWikiEntryFromExpertAnswer({
    slug: 'graph-algorithms',
    title: 'Graph Algorithms Mentor Notes',
    question: 'Hamiltonian cycle problemini hangi cerceveyle anlatmaliyim?',
    answer: [
      'Hamiltonian cycle problemini once karmasiklik sinifi ile konumlandir.',
      '- Kucuk inputlarda backtracking iyi bir baseline olur.',
    ].join('\n'),
    recordedAt: '2026-05-12T10:00:00.000Z',
    sourceLabel: 'mentor_queue_demo',
    tags: ['graph', 'mentoring'],
    aliases: ['hamiltonian cycle'],
  });
  const fixturePath = path.resolve(
    testDir,
    '..',
    '..',
    '..',
    'fixtures',
    'wiki-snapshots',
    'graph-algorithms.md',
  );
  const snapshot = await readFile(fixturePath, 'utf8');

  assert.equal(renderWikiEntryMarkdown(entry), snapshot);
});

test('reconciles sections and avoids duplicate bullets', () => {
  const base = createWikiEntryFromExpertAnswer({
    slug: 'graph-algorithms',
    title: 'Graph Algorithms Mentor Notes',
    question: 'Hamiltonian cycle nedir?',
    answer: '- Problemi once NP-complete ailesinde konumlandir.',
    recordedAt: '2026-05-12T10:00:00.000Z',
    sourceLabel: 'mentor_a',
    tags: ['graph'],
  });
  const incoming = createWikiEntryFromExpertAnswer({
    slug: 'graph-algorithms',
    title: 'Graph Algorithms Mentor Notes',
    question: 'Hamiltonian cycle nedir?',
    answer: [
      '- Problemi once NP-complete ailesinde konumlandir.',
      '- Kucuk inputlarda backtracking iyi bir baseline olur.',
    ].join('\n'),
    recordedAt: '2026-05-12T11:00:00.000Z',
    sourceLabel: 'mentor_b',
    tags: ['graph', 'search'],
    aliases: ['hamilton cycle'],
  });

  const merged = reconcileWikiEntries(base, incoming);
  const guidance = merged.sections.find(
    (section) => section.heading === 'Expert Guidance',
  );

  assert.deepEqual(guidance?.bullets, [
    'Problemi once NP-complete ailesinde konumlandir.',
    'Kucuk inputlarda backtracking iyi bir baseline olur.',
  ]);
  assert.deepEqual(merged.tags, ['graph', 'search']);
  assert.equal(merged.sources.length, 2);
});

test('queries entries across summary and aliases', () => {
  const graphEntry = createWikiEntryFromExpertAnswer({
    slug: 'graph-algorithms',
    title: 'Graph Algorithms Mentor Notes',
    question: 'Hamiltonian cycle nedir?',
    answer: '- Hamiltonian cycle problemini once karmasiklik sinifi ile acikla.',
    recordedAt: '2026-05-12T10:00:00.000Z',
    sourceLabel: 'mentor_queue_demo',
    aliases: ['hamiltonian'],
  });
  const pricingEntry = createWikiEntryFromExpertAnswer({
    slug: 'pricing',
    title: 'Pricing Mentor Notes',
    question: 'Fiyat denemesi nasil yapilir?',
    answer: '- Tek degiskenli bir deneme ile basla.',
    recordedAt: '2026-05-12T10:30:00.000Z',
    sourceLabel: 'mentor_queue_demo',
  });

  assert.deepEqual(queryWikiEntries([graphEntry, pricingEntry], 'hamiltonian'), [
    graphEntry,
  ]);
  assert.equal(queryWikiEntries([graphEntry, pricingEntry], 'retention').length, 0);
});

test('creates mentor-session writeback entries', () => {
  const entry = createWikiEntryFromMentorSession({
    topic: 'Graph algorithms',
    question: 'Hamiltonian cycle konusu nasil anlatilmali?',
    requesterMessages: ['Bir ornek akisi istiyorum.'],
    transcriptLines: [
      'Hamiltonian cycle problemini once karar problemi olarak konumlandir.',
      'Sonra kucuk bir backtracking ornegiyle ilerle.',
    ],
    expertName: 'Ayse Mentor',
    recordedAt: '2026-05-12T10:45:00.000Z',
    sourceLabel: 'esc-graph-1',
  });

  assert.equal(entry.slug, 'graph-algorithms');
  assert.equal(entry.sections[2]?.heading, 'Mentor Guidance');
  assert.equal(
    entry.sections[2]?.bullets[0],
    'Hamiltonian cycle problemini once karar problemi olarak konumlandir.',
  );
  assert.equal(slugifyWikiValue('Cizge / Hamilton Dongusu'), 'cizge-hamilton-dongusu');
});

test('upserts wiki entries in a directory and keeps markdown/json in sync', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'nokta-hoop-wiki-'));
  const first = createWikiEntryFromMentorSession({
    topic: 'Graph algorithms',
    question: 'Hamiltonian cycle konusu nasil anlatilmali?',
    requesterMessages: ['Bir ornek akisi istiyorum.'],
    transcriptLines: ['Problemi once karar problemi olarak acikla.'],
    expertName: 'Ayse Mentor',
    recordedAt: '2026-05-12T10:45:00.000Z',
    sourceLabel: 'esc-graph-1',
  });
  const second = createWikiEntryFromMentorSession({
    topic: 'Graph algorithms',
    question: 'Hamiltonian cycle konusu nasil anlatilmali?',
    requesterMessages: ['Karsilastirma da ekleyelim mi?'],
    transcriptLines: ['Backtracking ornegini kisa bir demo ile destekle.'],
    expertName: 'Ayse Mentor',
    recordedAt: '2026-05-12T10:55:00.000Z',
    sourceLabel: 'esc-graph-2',
  });

  const created = await upsertWikiEntryInDirectory(directory, first);
  const updated = await upsertWikiEntryInDirectory(directory, second);
  const stored = await loadWikiEntryFromDirectory(directory, first.slug);
  const markdown = await readFile(updated.markdownPath, 'utf8');
  const queried = await queryWikiEntriesInDirectory(directory, 'backtracking');

  assert.equal(created.created, true);
  assert.equal(updated.created, false);
  assert.ok(stored);
  assert.equal(stored?.entry.sources.length, 2);
  assert.match(markdown, /Backtracking ornegini kisa bir demo ile destekle\./);
  assert.equal(queried.length, 1);
  assert.equal(queried[0]?.entry.slug, first.slug);
});
