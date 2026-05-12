import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  queryWikiEntries,
  reconcileWikiEntries,
  renderWikiEntryMarkdown,
  slugifyWikiValue,
  type WikiEntry,
} from './knowledgeBase.ts';

export type WikiStoredEntry = {
  entry: WikiEntry;
  jsonPath: string;
  markdownPath: string;
};

export type WikiUpsertResult = WikiStoredEntry & {
  created: boolean;
};

function getEntryPaths(
  directory: string,
  slug: string,
): Omit<WikiStoredEntry, 'entry'> {
  const normalizedSlug = slugifyWikiValue(slug);
  return {
    jsonPath: path.join(directory, `${normalizedSlug}.json`),
    markdownPath: path.join(directory, `${normalizedSlug}.md`),
  };
}

export async function loadWikiEntryFromDirectory(
  directory: string,
  slug: string,
): Promise<WikiStoredEntry | null> {
  const { jsonPath, markdownPath } = getEntryPaths(directory, slug);

  try {
    const raw = await readFile(jsonPath, 'utf8');
    return {
      entry: JSON.parse(raw) as WikiEntry,
      jsonPath,
      markdownPath,
    };
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return null;
    }

    throw error;
  }
}

export async function readWikiMarkdownFromDirectory(
  directory: string,
  slug: string,
): Promise<string | null> {
  const { markdownPath } = getEntryPaths(directory, slug);

  try {
    return await readFile(markdownPath, 'utf8');
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return null;
    }

    throw error;
  }
}

export async function listWikiEntriesInDirectory(
  directory: string,
): Promise<WikiStoredEntry[]> {
  try {
    const names = await readdir(directory);
    const entries = await Promise.all(
      names
        .filter((name) => name.endsWith('.json'))
        .map(async (name) => {
          const slug = name.slice(0, -'.json'.length);
          return loadWikiEntryFromDirectory(directory, slug);
        }),
    );

    return entries
      .filter((entry): entry is WikiStoredEntry => entry !== null)
      .sort((left, right) => {
        const leftRecordedAt = left.entry.sources.at(-1)?.recordedAt ?? '';
        const rightRecordedAt = right.entry.sources.at(-1)?.recordedAt ?? '';
        return rightRecordedAt.localeCompare(leftRecordedAt);
      });
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return [];
    }

    throw error;
  }
}

export async function queryWikiEntriesInDirectory(
  directory: string,
  term: string,
): Promise<WikiStoredEntry[]> {
  const entries = await listWikiEntriesInDirectory(directory);
  const matches = queryWikiEntries(
    entries.map((entry) => entry.entry),
    term,
  );
  const matchesBySlug = new Set(matches.map((entry) => entry.slug));

  return entries.filter((entry) => matchesBySlug.has(entry.entry.slug));
}

export async function upsertWikiEntryInDirectory(
  directory: string,
  incoming: WikiEntry,
): Promise<WikiUpsertResult> {
  await mkdir(directory, { recursive: true });

  const existing = await loadWikiEntryFromDirectory(directory, incoming.slug);
  const entry = existing
    ? reconcileWikiEntries(existing.entry, incoming)
    : incoming;
  const { jsonPath, markdownPath } = getEntryPaths(directory, entry.slug);

  await writeFile(jsonPath, JSON.stringify(entry, null, 2), 'utf8');
  await writeFile(markdownPath, renderWikiEntryMarkdown(entry), 'utf8');

  return {
    created: existing === null,
    entry,
    jsonPath,
    markdownPath,
  };
}
