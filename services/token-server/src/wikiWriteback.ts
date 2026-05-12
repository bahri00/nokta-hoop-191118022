import path from 'node:path';

import type { CallTranscript } from '@nokta-hoop/hoop-call';
import type {
  EscalationRequest,
  MentorSessionMessage,
} from '@nokta-hoop/hoop-core';
import {
  createWikiEntryFromMentorSession,
  listWikiEntriesInDirectory,
  loadWikiEntryFromDirectory,
  queryWikiEntriesInDirectory,
  readWikiMarkdownFromDirectory,
  slugifyWikiValue,
  upsertWikiEntryInDirectory,
  type WikiEntry,
} from '@nokta-hoop/hoop-wiki';

export type EscalationWritebackResult = {
  status: 'completed' | 'skipped' | 'failed';
  slug?: string;
  markdownPath?: string;
  jsonPath?: string;
  error?: string;
  entry?: WikiEntry;
};

export function getWikiDirectory(): string {
  const configured = process.env.HOOP_WIKI_DIR?.trim();

  if (configured) {
    return path.resolve(configured);
  }

  return path.resolve(process.cwd(), 'data', 'wiki');
}

export function collectRequesterMessages(input: {
  request: EscalationRequest;
  mentorMessages: MentorSessionMessage[];
  requesterMessages?: string[];
}): string[] {
  const candidateMessages = [
    input.request.question,
    ...(input.requesterMessages ?? []),
    ...input.mentorMessages
      .filter((message) => message.role === 'requester')
      .map((message) => message.text),
  ];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const candidate of candidateMessages) {
    const normalized = candidate.replace(/\s+/g, ' ').trim();

    if (!normalized) {
      continue;
    }

    const key = normalized.toLocaleLowerCase('tr');
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    result.push(normalized);
  }

  return result;
}

export async function writeEscalationToWiki(input: {
  request: EscalationRequest;
  mentorMessages: MentorSessionMessage[];
  transcript: CallTranscript | null;
  requesterMessages?: string[];
}): Promise<EscalationWritebackResult> {
  if (!input.transcript || input.transcript.items.length === 0) {
    return {
      status: 'skipped',
      error: 'Transcript did not contain mentor speech.',
    };
  }

  const transcriptLines = input.transcript.items
    .map((item) => item.text.trim())
    .filter(Boolean);

  if (transcriptLines.length === 0) {
    return {
      status: 'skipped',
      error: 'Transcript did not contain mentor speech.',
    };
  }

  const requesterMessages = collectRequesterMessages({
    request: input.request,
    mentorMessages: input.mentorMessages,
    requesterMessages: input.requesterMessages,
  });
  const slug = slugifyWikiValue(input.request.topic);
  const entry = createWikiEntryFromMentorSession({
    slug,
    title: `Mentor Notes: ${input.request.topic}`,
    topic: input.request.topic,
    question: input.request.question,
    requesterMessages,
    transcriptLines,
    expertName: input.request.expert?.name,
    recordedAt:
      input.request.resolvedAt ??
      input.transcript.generatedAt ??
      new Date().toISOString(),
    sourceLabel: input.request.id,
    tags: [input.request.callType, input.request.requester.id],
    aliases: [input.request.requester.name],
  });
  const stored = await upsertWikiEntryInDirectory(getWikiDirectory(), entry);

  return {
    status: 'completed',
    slug: stored.entry.slug,
    markdownPath: stored.markdownPath,
    jsonPath: stored.jsonPath,
    entry: stored.entry,
  };
}

export async function listWikiEntries(query?: string) {
  return query?.trim()
    ? queryWikiEntriesInDirectory(getWikiDirectory(), query)
    : listWikiEntriesInDirectory(getWikiDirectory());
}

export async function getWikiEntry(slug: string) {
  const entry = await loadWikiEntryFromDirectory(getWikiDirectory(), slug);

  if (!entry) {
    return null;
  }

  const markdown =
    (await readWikiMarkdownFromDirectory(getWikiDirectory(), slug)) ?? '';

  return {
    ...entry,
    markdown,
  };
}
