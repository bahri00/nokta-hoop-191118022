import { getTokenServerUrl } from './transcript';

export type KnowledgeWikiSource = {
  kind: string;
  label: string;
  recordedAt: string;
};

export type KnowledgeWikiSection = {
  heading: string;
  bullets: string[];
};

export type KnowledgeWikiEntry = {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  aliases: string[];
  sections: KnowledgeWikiSection[];
  sources: KnowledgeWikiSource[];
};

export type KnowledgeWikiListItem = {
  entry: KnowledgeWikiEntry;
  jsonPath: string;
  markdownPath: string;
};

export type KnowledgeWikiEntryDetail = KnowledgeWikiListItem & {
  markdown: string;
};

type KnowledgeWikiListResponse = {
  count: number;
  entries: KnowledgeWikiListItem[];
  query: string | null;
};

export async function listKnowledgeWikiEntries(input: {
  query?: string;
} = {}): Promise<KnowledgeWikiListItem[]> {
  const query = input.query?.trim();
  const suffix = query
    ? `?query=${encodeURIComponent(query)}`
    : '';
  const response = await fetch(`${getTokenServerUrl()}/wiki${suffix}`);

  if (!response.ok) {
    throw new Error(await getResponseMessage(response, 'Wiki listesi yuklenemedi.'));
  }

  const body = (await response.json()) as KnowledgeWikiListResponse;
  if (!Array.isArray(body.entries)) {
    throw new Error('Wiki listesi yaniti gecersiz.');
  }

  return body.entries;
}

export async function getKnowledgeWikiEntry(
  slug: string,
): Promise<KnowledgeWikiEntryDetail> {
  const response = await fetch(
    `${getTokenServerUrl()}/wiki/${encodeURIComponent(slug)}`,
  );

  if (!response.ok) {
    throw new Error(await getResponseMessage(response, 'Wiki kaydi yuklenemedi.'));
  }

  const body = (await response.json()) as KnowledgeWikiEntryDetail;
  if (!body.entry?.slug || typeof body.markdown !== 'string') {
    throw new Error('Wiki kaydi yaniti gecersiz.');
  }

  return body;
}

async function getResponseMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `${fallback} ${response.status}`;
  } catch {
    return `${fallback} ${response.status}`;
  }
}
