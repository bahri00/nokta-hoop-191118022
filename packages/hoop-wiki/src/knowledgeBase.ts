export type WikiSourceKind = 'expert_answer' | 'mentor_transcript' | 'note';

export type WikiSource = {
  kind: WikiSourceKind;
  label: string;
  recordedAt: string;
};

export type WikiSection = {
  heading: string;
  bullets: string[];
};

export type WikiEntry = {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  aliases: string[];
  sections: WikiSection[];
  sources: WikiSource[];
};

export type IngestExpertAnswerInput = {
  slug: string;
  title: string;
  question: string;
  answer: string;
  recordedAt: string;
  sourceLabel: string;
  tags?: string[];
  aliases?: string[];
};

export type IngestMentorSessionInput = {
  topic: string;
  question: string;
  requesterMessages: string[];
  transcriptLines: string[];
  expertName?: string;
  recordedAt: string;
  sourceLabel: string;
  slug?: string;
  title?: string;
  tags?: string[];
  aliases?: string[];
};

const BULLET_PREFIX = /^[-*]\s+/;

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const trimmed = value.trim();

    if (!trimmed) {
      continue;
    }

    const key = trimmed.toLocaleLowerCase('en-US');

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

export function slugifyWikiValue(value: string): string {
  const normalized = value
    .trim()
    .toLocaleLowerCase('en-US')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized || 'entry';
}

function normalizeBullet(value: string): string {
  return value.replace(BULLET_PREFIX, '').replace(/\s+/g, ' ').trim();
}

function extractBullets(answer: string): string[] {
  const lines = answer
    .split(/\r?\n/)
    .map(normalizeBullet)
    .filter(Boolean);

  return lines.length > 0 ? lines : [normalizeBullet(answer)];
}

function mergeSections(base: WikiSection[], incoming: WikiSection[]): WikiSection[] {
  const merged = new Map<string, WikiSection>();

  for (const section of [...base, ...incoming]) {
    const key = section.heading.trim().toLocaleLowerCase('en-US');
    const existing = merged.get(key);

    if (!existing) {
      merged.set(key, {
        heading: section.heading.trim(),
        bullets: uniqueStrings(section.bullets),
      });
      continue;
    }

    existing.bullets = uniqueStrings([...existing.bullets, ...section.bullets]);
  }

  return [...merged.values()];
}

function mergeSources(base: WikiSource[], incoming: WikiSource[]): WikiSource[] {
  const seen = new Set<string>();
  const result: WikiSource[] = [];

  for (const source of [...base, ...incoming]) {
    const key = [
      source.kind,
      source.label.trim().toLocaleLowerCase('en-US'),
      source.recordedAt.trim(),
    ].join(':');

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    result.push({
      kind: source.kind,
      label: source.label.trim(),
      recordedAt: source.recordedAt.trim(),
    });
  }

  return result;
}

export function createWikiEntryFromExpertAnswer(
  input: IngestExpertAnswerInput,
): WikiEntry {
  const bullets = extractBullets(input.answer);

  return {
    slug: input.slug.trim(),
    title: input.title.trim(),
    summary: bullets[0] ?? normalizeBullet(input.answer),
    tags: uniqueStrings(input.tags ?? []),
    aliases: uniqueStrings(input.aliases ?? []),
    sections: [
      {
        heading: 'Context',
        bullets: [`Question: ${input.question.trim()}`],
      },
      {
        heading: 'Expert Guidance',
        bullets,
      },
    ],
    sources: [
      {
        kind: 'expert_answer',
        label: input.sourceLabel.trim(),
        recordedAt: input.recordedAt.trim(),
      },
    ],
  };
}

export function createWikiEntryFromMentorSession(
  input: IngestMentorSessionInput,
): WikiEntry {
  const transcriptLines = uniqueStrings(input.transcriptLines.map(normalizeBullet));
  const requesterMessages = uniqueStrings(
    input.requesterMessages.map((message) => message.trim()),
  );
  const expertName = input.expertName?.trim() || 'Mentor';
  const summary =
    transcriptLines[0] ??
    requesterMessages[0] ??
    normalizeBullet(input.question);
  const title =
    input.title?.trim() || `Mentor Notes: ${input.topic.trim() || 'General Support'}`;

  return {
    slug: input.slug?.trim() || slugifyWikiValue(input.topic || input.question),
    title,
    summary,
    tags: uniqueStrings(['mentor', 'writeback', ...(input.tags ?? [])]),
    aliases: uniqueStrings([
      input.topic,
      input.question,
      input.expertName ?? '',
      ...(input.aliases ?? []),
    ]),
    sections: [
      {
        heading: 'Context',
        bullets: [
          `Topic: ${input.topic.trim() || 'General support'}`,
          `Question: ${input.question.trim()}`,
        ],
      },
      ...(requesterMessages.length > 0
        ? [
            {
              heading: 'Requester Messages',
              bullets: requesterMessages,
            },
          ]
        : []),
      {
        heading: 'Mentor Guidance',
        bullets:
          transcriptLines.length > 0
            ? transcriptLines
            : ['No mentor speech detected in transcript.'],
      },
    ],
    sources: [
      {
        kind: 'mentor_transcript',
        label: `${expertName} via ${input.sourceLabel.trim()}`,
        recordedAt: input.recordedAt.trim(),
      },
    ],
  };
}

export function reconcileWikiEntries(
  base: WikiEntry,
  incoming: WikiEntry,
): WikiEntry {
  if (base.slug.trim() !== incoming.slug.trim()) {
    throw new Error(
      `Cannot reconcile wiki entries with different slugs: ${base.slug} !== ${incoming.slug}`,
    );
  }

  const summary =
    incoming.summary.trim().length > base.summary.trim().length
      ? incoming.summary.trim()
      : base.summary.trim();

  return {
    slug: base.slug.trim(),
    title: base.title.trim() || incoming.title.trim(),
    summary,
    tags: uniqueStrings([...base.tags, ...incoming.tags]),
    aliases: uniqueStrings([...base.aliases, ...incoming.aliases]),
    sections: mergeSections(base.sections, incoming.sections),
    sources: mergeSources(base.sources, incoming.sources),
  };
}

export function renderWikiEntryMarkdown(entry: WikiEntry): string {
  const lines: string[] = [
    `# ${entry.title}`,
    '',
    `> Mentor writeback for \`${entry.slug}\``,
    '',
    `Updated: ${entry.sources.at(-1)?.recordedAt ?? 'unknown'}`,
    `Tags: ${entry.tags.join(', ') || 'none'}`,
    `Aliases: ${entry.aliases.join(', ') || 'none'}`,
    '',
    '## Summary',
    '',
    entry.summary,
  ];

  for (const section of entry.sections) {
    lines.push('', `## ${section.heading}`, '');

    for (const bullet of section.bullets) {
      lines.push(`- ${bullet}`);
    }
  }

  lines.push('', '## Sources', '');

  for (const source of entry.sources) {
    lines.push(`- ${source.label} (${source.kind}, ${source.recordedAt})`);
  }

  return `${lines.join('\n')}\n`;
}

export function queryWikiEntries(entries: WikiEntry[], term: string): WikiEntry[] {
  const normalizedTerm = term.trim().toLocaleLowerCase('en-US');

  if (!normalizedTerm) {
    return [...entries];
  }

  return entries.filter((entry) => {
    const haystack = [
      entry.slug,
      entry.title,
      entry.summary,
      ...entry.tags,
      ...entry.aliases,
      ...entry.sections.flatMap((section) => [section.heading, ...section.bullets]),
      ...entry.sources.flatMap((source) => [source.kind, source.label]),
    ]
      .join('\n')
      .toLocaleLowerCase('en-US');

    return haystack.includes(normalizedTerm);
  });
}
