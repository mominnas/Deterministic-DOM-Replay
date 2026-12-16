import { describe, expect, it } from 'vitest';
import {
  CheckpointMarkerSchema,
  DomNodeSnapshotSchema,
  MutationEventSchema,
  RecordedSessionSchema,
  VisualDiffReportSchema
} from './index.js';

describe('@dom-replay/shared schemas', () => {
  const sampleSnapshot = {
    id: 1,
    nodeType: 9 as const,
    childNodes: [
      {
        id: 2,
        nodeType: 1 as const,
        tagName: 'div',
        attributes: { id: 'app', 'data-theme': 'light' },
        childNodes: [
          {
            id: 3,
            nodeType: 3 as const,
            textContent: 'Hello Deterministic Replay'
          }
        ]
      }
    ]
  };

  it('validates recursive DomNodeSnapshot payloads', () => {
    const parsed = DomNodeSnapshotSchema.parse(sampleSnapshot);
    expect(parsed.id).toBe(1);
    expect(parsed.childNodes?.[0]?.tagName).toBe('div');
    expect(parsed.childNodes?.[0]?.childNodes?.[0]?.textContent).toBe('Hello Deterministic Replay');
  });

  it('rejects DomNodeSnapshot with invalid nodeType or non-positive id', () => {
    expect(() =>
      DomNodeSnapshotSchema.parse({ id: 0, nodeType: 1, tagName: 'div' })
    ).toThrow();
    expect(() =>
      DomNodeSnapshotSchema.parse({ id: 1, nodeType: 99, tagName: 'div' })
    ).toThrow();
  });

  it('validates all five MutationEvent discriminated union variants', () => {
    const events = [
      {
        type: 'attribute',
        seq: 0,
        timestampMs: 12.5,
        nodeId: 2,
        attributeName: 'class',
        oldValue: 'btn',
        newValue: 'btn active'
      },
      {
        type: 'characterData',
        seq: 1,
        timestampMs: 25,
        nodeId: 3,
        oldValue: 'Old',
        newValue: 'New'
      },
      {
        type: 'childList',
        seq: 2,
        timestampMs: 31.2,
        parentId: 2,
        addedNodes: [{ id: 4, nodeType: 1, tagName: 'span' }],
        removedNodeIds: [3],
        previousSiblingId: null,
        nextSiblingId: null
      },
      {
        type: 'scroll',
        seq: 3,
        timestampMs: 44,
        nodeId: null,
        scrollX: 0,
        scrollY: 240
      },
      {
        type: 'viewport',
        seq: 4,
        timestampMs: 50,
        width: 1280,
        height: 720,
        devicePixelRatio: 1
      }
    ];

    for (const event of events) {
      const parsed = MutationEventSchema.parse(event);
      expect(parsed.type).toBe(event.type);
    }
  });

  it('rejects unknown MutationEvent variants and negative sequence numbers', () => {
    expect(() =>
      MutationEventSchema.parse({
        type: 'mouseMove',
        seq: 0,
        timestampMs: 1
      })
    ).toThrow();

    expect(() =>
      MutationEventSchema.parse({
        type: 'scroll',
        seq: -1,
        timestampMs: 10,
        nodeId: null,
        scrollX: 0,
        scrollY: 10
      })
    ).toThrow();
  });

  it('validates CheckpointMarker, RecordedSession, and VisualDiffReport schemas', () => {
    const checkpoint = CheckpointMarkerSchema.parse({
      id: 'cp-1',
      sessionId: 'sess-1',
      name: 'after-modal-open',
      seq: 4,
      timestampMs: 150.25,
      metadata: { filter: 'all' }
    });

    const session = RecordedSessionSchema.parse({
      id: 'sess-1',
      projectId: 'proj-1',
      buildId: 'build-1',
      name: 'demo-board-flow',
      targetUrl: 'http://127.0.0.1:5174',
      viewport: { width: 1280, height: 720 },
      status: 'completed',
      startedAt: '2026-12-16T12:00:00.000Z',
      endedAt: '2026-12-16T12:01:00.000Z',
      initialSnapshot: sampleSnapshot,
      eventCount: 5,
      checkpoints: [checkpoint]
    });

    expect(session.checkpoints).toHaveLength(1);

    const report = VisualDiffReportSchema.parse({
      id: 'diff-1',
      projectId: 'proj-1',
      baselineSessionId: 'sess-0',
      candidateSessionId: 'sess-1',
      checkpointName: 'after-modal-open',
      status: 'passed',
      mismatchPixels: 12,
      totalPixels: 921600,
      mismatchRatio: 0.000013,
      threshold: 0.01,
      width: 1280,
      height: 720,
      baselineArtifactPath: 'artifacts/baseline.png',
      candidateArtifactPath: 'artifacts/candidate.png',
      diffArtifactPath: 'artifacts/diff.png',
      createdAt: '2026-12-16T12:02:00.000Z',
      completedAt: '2026-12-16T12:02:03.000Z'
    });

    expect(report.status).toBe('passed');
    expect(() =>
      VisualDiffReportSchema.parse({
        ...report,
        mismatchRatio: 1.5
      })
    ).toThrow();
  });
});
