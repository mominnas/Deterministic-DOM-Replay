// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { assignNodeId, DomRecorder, NodeIdRegistry } from './index.js';

describe('@dom-replay/recorder baseline stubs', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <main id="fixture-root">
        <h1 class="title">Deterministic Fixture</h1>
        <button id="action-btn">Toggle</button>
      </main>
    `;
  });

  it('assigns stable, monotonic node IDs against a JSDOM fixture', () => {
    const registry = new NodeIdRegistry();
    const root = document.getElementById('fixture-root');
    const heading = document.querySelector('h1');
    const button = document.getElementById('action-btn');

    expect(root).not.toBeNull();
    expect(heading).not.toBeNull();
    expect(button).not.toBeNull();

    const rootId = assignNodeId(root!, registry);
    const headingId = assignNodeId(heading!, registry);
    const buttonId = assignNodeId(button!, registry);

    expect([rootId, headingId, buttonId]).toEqual([1, 2, 3]);
    expect(registry.assign(heading!)).toBe(2);
    expect(registry.getId(button!)).toBe(3);
    expect(registry.getNode(1)).toBe(root);
    expect(registry.size()).toBe(3);

    registry.reset();
    expect(registry.size()).toBe(0);
    expect(registry.assign(button!)).toBe(1);
  });

  it('manages DomRecorder lifecycle stubs and checkpoint marking', () => {
    let clock = 100;
    const onCheckpoint = vi.fn();
    const root = document.getElementById('fixture-root')!;

    const recorder = new DomRecorder({
      sessionId: 'session-test-01',
      root,
      now: () => clock,
      onCheckpoint
    });

    expect(recorder.getStatus()).toBe('idle');
    expect(recorder.isRecording()).toBe(false);
    expect(() => recorder.markCheckpoint('before-start')).toThrow(/not recording/i);

    recorder.start();
    expect(recorder.getStatus()).toBe('recording');
    expect(recorder.isRecording()).toBe(true);
    expect(recorder.getNodeRegistry().getId(root)).toBe(1);

    clock = 142.5;
    const cp = recorder.markCheckpoint('initial-render', { route: '/board' });
    expect(cp).toEqual({
      id: 'session-test-01:cp:0',
      sessionId: 'session-test-01',
      name: 'initial-render',
      seq: 0,
      timestampMs: 42.5,
      metadata: { route: '/board' }
    });
    expect(onCheckpoint).toHaveBeenCalledTimes(1);
    expect(recorder.getCheckpoints()).toHaveLength(1);

    expect(() => recorder.markCheckpoint('   ')).toThrow(/non-empty/i);

    recorder.stop();
    expect(recorder.getStatus()).toBe('stopped');
    expect(recorder.isRecording()).toBe(false);
    expect(() => recorder.markCheckpoint('after-stop')).toThrow(/not recording/i);
  });
});
