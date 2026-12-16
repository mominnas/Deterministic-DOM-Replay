import { z } from 'zod';

/**
 * DOM node types mirroring the standard WHATWG DOM Node.nodeType constants
 * supported during deterministic snapshot serialization.
 */
export const DomNodeTypeSchema = z.union([
  z.literal(1), // ELEMENT_NODE
  z.literal(3), // TEXT_NODE
  z.literal(8), // COMMENT_NODE
  z.literal(9), // DOCUMENT_NODE
  z.literal(10), // DOCUMENT_TYPE_NODE
  z.literal(11) // DOCUMENT_FRAGMENT_NODE
]);

export type DomNodeType = z.infer<typeof DomNodeTypeSchema>;

export interface DomNodeSnapshot {
  id: number;
  nodeType: DomNodeType;
  tagName?: string;
  attributes?: Record<string, string>;
  textContent?: string;
  isSvg?: boolean;
  childNodes?: DomNodeSnapshot[];
}

export const DomNodeSnapshotSchema: z.ZodType<DomNodeSnapshot> = z.lazy(() =>
  z.object({
    id: z.number().int().positive(),
    nodeType: DomNodeTypeSchema,
    tagName: z.string().min(1).optional(),
    attributes: z.record(z.string(), z.string()).optional(),
    textContent: z.string().optional(),
    isSvg: z.boolean().optional(),
    childNodes: z.array(DomNodeSnapshotSchema).optional()
  })
);

const BaseMutationEventSchema = z.object({
  seq: z.number().int().nonnegative(),
  timestampMs: z.number().nonnegative()
});

export const AttributeMutationEventSchema = BaseMutationEventSchema.extend({
  type: z.literal('attribute'),
  nodeId: z.number().int().positive(),
  attributeName: z.string().min(1),
  oldValue: z.string().nullable(),
  newValue: z.string().nullable()
});

export const CharacterDataMutationEventSchema = BaseMutationEventSchema.extend({
  type: z.literal('characterData'),
  nodeId: z.number().int().positive(),
  oldValue: z.string().nullable(),
  newValue: z.string()
});

export const ChildListMutationEventSchema = BaseMutationEventSchema.extend({
  type: z.literal('childList'),
  parentId: z.number().int().positive(),
  addedNodes: z.array(DomNodeSnapshotSchema),
  removedNodeIds: z.array(z.number().int().positive()),
  previousSiblingId: z.number().int().positive().nullable(),
  nextSiblingId: z.number().int().positive().nullable()
});

export const ScrollMutationEventSchema = BaseMutationEventSchema.extend({
  type: z.literal('scroll'),
  nodeId: z.number().int().positive().nullable(),
  scrollX: z.number(),
  scrollY: z.number()
});

export const ViewportMutationEventSchema = BaseMutationEventSchema.extend({
  type: z.literal('viewport'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  devicePixelRatio: z.number().positive().default(1)
});

export const MutationEventSchema = z.discriminatedUnion('type', [
  AttributeMutationEventSchema,
  CharacterDataMutationEventSchema,
  ChildListMutationEventSchema,
  ScrollMutationEventSchema,
  ViewportMutationEventSchema
]);

export type AttributeMutationEvent = z.infer<typeof AttributeMutationEventSchema>;
export type CharacterDataMutationEvent = z.infer<typeof CharacterDataMutationEventSchema>;
export type ChildListMutationEvent = z.infer<typeof ChildListMutationEventSchema>;
export type ScrollMutationEvent = z.infer<typeof ScrollMutationEventSchema>;
export type ViewportMutationEvent = z.infer<typeof ViewportMutationEventSchema>;
export type MutationEvent = z.infer<typeof MutationEventSchema>;

export const CheckpointMarkerSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  name: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestampMs: z.number().nonnegative(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

export type CheckpointMarker = z.infer<typeof CheckpointMarkerSchema>;

export const SessionStatusSchema = z.enum(['recording', 'completed', 'failed']);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

export const ViewportDimensionsSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive()
});

export type ViewportDimensions = z.infer<typeof ViewportDimensionsSchema>;

export const RecordedSessionSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  buildId: z.string().min(1).nullable().optional(),
  name: z.string().min(1),
  targetUrl: z.string().min(1),
  viewport: ViewportDimensionsSchema,
  status: SessionStatusSchema,
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable().optional(),
  initialSnapshot: DomNodeSnapshotSchema,
  eventCount: z.number().int().nonnegative(),
  checkpoints: z.array(CheckpointMarkerSchema).default([])
});

export type RecordedSession = z.infer<typeof RecordedSessionSchema>;

export const DiffJobStatusSchema = z.enum(['queued', 'running', 'passed', 'failed', 'error']);
export type DiffJobStatus = z.infer<typeof DiffJobStatusSchema>;

export const VisualDiffReportSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  baselineSessionId: z.string().min(1),
  candidateSessionId: z.string().min(1),
  checkpointName: z.string().min(1),
  status: DiffJobStatusSchema,
  mismatchPixels: z.number().int().nonnegative().nullable(),
  totalPixels: z.number().int().positive().nullable(),
  mismatchRatio: z.number().min(0).max(1).nullable(),
  threshold: z.number().min(0).max(1),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  baselineArtifactPath: z.string().min(1).nullable().optional(),
  candidateArtifactPath: z.string().min(1).nullable().optional(),
  diffArtifactPath: z.string().min(1).nullable().optional(),
  errorMessage: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable().optional()
});

export type VisualDiffReport = z.infer<typeof VisualDiffReportSchema>;

export const ServiceHealthSchema = z.object({
  ok: z.boolean(),
  latencyMs: z.number().nonnegative(),
  error: z.string().optional()
});

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  timestamp: z.string().datetime(),
  services: z.object({
    postgres: ServiceHealthSchema,
    redis: ServiceHealthSchema
  })
});

export type ServiceHealth = z.infer<typeof ServiceHealthSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
