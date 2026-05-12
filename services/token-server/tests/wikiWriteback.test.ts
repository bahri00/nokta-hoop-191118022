import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import type { CallTranscript } from '@nokta-hoop/hoop-call';
import type {
  EscalationRequest,
  MentorSessionMessage,
} from '@nokta-hoop/hoop-core';

import {
  collectRequesterMessages,
  writeEscalationToWiki,
} from '../src/wikiWriteback.ts';

const resolvedEscalation: EscalationRequest = {
  id: 'esc-graph-1',
  status: 'resolved',
  topic: 'Graph algorithms',
  question: 'Hamiltonian cycle konusu nasil anlatilmali?',
  requester: {
    id: 'student_demo',
    name: 'Student Demo',
  },
  expert: {
    id: 'mentor_demo',
    name: 'Ayse Mentor',
  },
  callType: 'livestream',
  callId: 'mentor-graph-1',
  createdAt: '2026-05-12T10:00:00.000Z',
  updatedAt: '2026-05-12T11:00:00.000Z',
  resolvedAt: '2026-05-12T11:00:00.000Z',
};

const transcript: CallTranscript = {
  id: 'livestream:mentor-graph-1:transcript',
  callId: 'mentor-graph-1',
  callType: 'livestream',
  status: 'ready',
  language: 'tr',
  generatedAt: '2026-05-12T10:58:00.000Z',
  items: [
    {
      id: 'line-1',
      speakerLabel: 'Ayse Mentor',
      text: 'Hamiltonian cycle problemini once karar problemi olarak acikla.',
      startedAtMs: 0,
      endedAtMs: 1500,
    },
  ],
};

test('collects requester messages without duplicates', () => {
  const mentorMessages: MentorSessionMessage[] = [
    {
      id: 'msg-1',
      escalationId: resolvedEscalation.id,
      role: 'requester',
      author: resolvedEscalation.requester,
      text: 'Bir ornek akisi istiyorum.',
      createdAt: '2026-05-12T10:10:00.000Z',
    },
    {
      id: 'msg-2',
      escalationId: resolvedEscalation.id,
      role: 'requester',
      author: resolvedEscalation.requester,
      text: 'Bir ornek akisi istiyorum.',
      createdAt: '2026-05-12T10:11:00.000Z',
    },
  ];

  assert.deepEqual(
    collectRequesterMessages({
      request: resolvedEscalation,
      mentorMessages,
      requesterMessages: ['Bir ornek akisi istiyorum.', 'Karsilastirma da olsun.'],
    }),
    [
      'Hamiltonian cycle konusu nasil anlatilmali?',
      'Bir ornek akisi istiyorum.',
      'Karsilastirma da olsun.',
    ],
  );
});

test('writes resolved escalations to the wiki directory', async () => {
  const previousWikiDir = process.env.HOOP_WIKI_DIR;
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'nokta-hoop-server-wiki-'));
  process.env.HOOP_WIKI_DIR = tempDir;

  try {
    const result = await writeEscalationToWiki({
      request: resolvedEscalation,
      mentorMessages: [],
      transcript,
      requesterMessages: ['Bir ornek akisi istiyorum.'],
    });

    assert.equal(result.status, 'completed');
    assert.equal(result.slug, 'graph-algorithms');
    assert.match(
      result.entry?.sections[2]?.bullets[0] ?? '',
      /Hamiltonian cycle problemini once karar problemi olarak acikla\./,
    );
  } finally {
    if (previousWikiDir === undefined) {
      delete process.env.HOOP_WIKI_DIR;
    } else {
      process.env.HOOP_WIKI_DIR = previousWikiDir;
    }
  }
});
