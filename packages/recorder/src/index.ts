import { CheckpointMarkerSchema, type CheckpointMarker } from '@dom-replay/shared';

/**
 * Deterministic monotonic node-ID registry stub for Milestone 1 snapshot &
 * mutation tracking. Assigns each DOM Node a stable positive integer ID within
 * a recording session.
 */
export class NodeIdRegistry {
  private nextId = 1;
  private nodeToId = new WeakMap<Node, number>();
  private idToNode = new Map<number, Node>();

  assign(node: Node): number {
    const existing = this.nodeToId.get(node);
    if (existing !== undefined) {
      return existing;
    }

    const id = this.nextId++;
    this.nodeToId.set(node, id);
    this.idToNode.set(id, node);
    return id;
  }

  getId(node: Node): number | undefined {
    return this.nodeToId.get(node);
  }

  getNode(id: number): Node | undefined {
    return this.idToNode.get(id);
  }

  size(): number {
    return this.idToNode.size;
  }

  reset(): void {
    this.nextId = 1;
    this.nodeToId = new WeakMap<Node, number>();
    this.idToNode.clear();
  }
}

export function assignNodeId(node: Node, registry: NodeIdRegistry): number {
  return registry.assign(node);
}

export interface DomRecorderOptions {
  sessionId?: string;
  root?: Document | Element;
  now?: () => number;
  onCheckpoint?: (checkpoint: CheckpointMarker) => void;
}

export type RecorderStatus = 'idle' | 'recording' | 'stopped';

/**
 * Foundational DomRecorder interface stub.
 *
 * Full initial DOM serialization, MutationObserver capture, and batched
 * transport are intentionally deferred to Milestone 1.
 */
export class DomRecorder {
  private readonly sessionId: string;
  private readonly root: Document | Element | undefined;
  private readonly now: () => number;
  private readonly onCheckpoint: ((checkpoint: CheckpointMarker) => void) | undefined;
  private readonly nodeRegistry = new NodeIdRegistry();

  private status: RecorderStatus = 'idle';
  private startedAtMs = 0;
  private seq = 0;
  private checkpoints: CheckpointMarker[] = [];

  constructor(options: DomRecorderOptions = {}) {
    this.sessionId = options.sessionId ?? 'session-local-stub';
    this.root = options.root;
    this.now = options.now ?? (() => performance.now());
    this.onCheckpoint = options.onCheckpoint;
  }

  start(): void {
    if (this.status === 'recording') {
      return;
    }

    this.nodeRegistry.reset();
    this.checkpoints = [];
    this.seq = 0;
    this.startedAtMs = this.now();
    this.status = 'recording';

    if (this.root) {
      this.nodeRegistry.assign(this.root);
    }
  }

  stop(): void {
    if (this.status !== 'recording') {
      return;
    }

    this.status = 'stopped';
  }

  markCheckpoint(name: string, metadata?: Record<string, unknown>): CheckpointMarker {
    if (this.status !== 'recording') {
      throw new Error('Cannot mark checkpoint when DomRecorder is not recording.');
    }

    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Checkpoint name must be a non-empty string.');
    }

    const seq = this.seq++;
    const elapsedMs = Math.max(0, Number((this.now() - this.startedAtMs).toFixed(3)));
    const checkpoint = CheckpointMarkerSchema.parse({
      id: `${this.sessionId}:cp:${seq}`,
      sessionId: this.sessionId,
      name: trimmed,
      seq,
      timestampMs: elapsedMs,
      ...(metadata ? { metadata } : {})
    });

    this.checkpoints.push(checkpoint);
    this.onCheckpoint?.(checkpoint);
    return checkpoint;
  }

  assignNodeId(node: Node): number {
    return this.nodeRegistry.assign(node);
  }

  getNodeRegistry(): NodeIdRegistry {
    return this.nodeRegistry;
  }

  getStatus(): RecorderStatus {
    return this.status;
  }

  isRecording(): boolean {
    return this.status === 'recording';
  }

  getCheckpoints(): readonly CheckpointMarker[] {
    return this.checkpoints;
  }
}
