import { useCallback, useEffect, useState } from 'react';
import { HealthResponseSchema, type HealthResponse } from '@dom-replay/shared';

type WorkbenchTab = 'sessions' | 'replay' | 'diffs';

interface TabMetadata {
  id: WorkbenchTab;
  label: string;
  milestone: string;
  summary: string;
  plannedCapabilities: string[];
}

const TABS: TabMetadata[] = [
  {
    id: 'sessions',
    label: 'Sessions',
    milestone: 'Milestone 1',
    summary: 'Browse recorded DOM sessions, inspect event chunk ranges, and filter by build or checkpoint.',
    plannedCapabilities: [
      'Ingest initial DomNodeSnapshot payloads and batched MutationEvent chunks via /api/sessions',
      'Group recorded sessions by project and build commit SHA',
      'Inspect checkpoint markers and session metadata'
    ]
  },
  {
    id: 'replay',
    label: 'Replay Viewer',
    milestone: 'Milestone 2',
    summary: 'Deterministically reconstruct and scrub through DOM snapshots inside an isolated sandbox iframe.',
    plannedCapabilities: [
      'Sandboxed iframe DOM reconstruction with deterministic node-ID mapping',
      'Timeline scrubber with play/pause, stepping, and checkpoint jump points',
      'Viewport and scroll state fidelity without external network fetches'
    ]
  },
  {
    id: 'diffs',
    label: 'Visual Diffs',
    milestone: 'Milestone 3',
    summary: 'Compare baseline and candidate checkpoint renders using headless system Chrome, pngjs, and pixelmatch.',
    plannedCapabilities: [
      'Queue Redis-backed diff jobs between baseline and candidate checkpoints',
      'Inspect mismatch ratios, pixel counts, and generated diff PNG artifacts',
      'Approve or fail visual regressions against per-checkpoint thresholds'
    ]
  }
];

type HealthState =
  | { kind: 'loading' }
  | { kind: 'loaded'; data: HealthResponse }
  | { kind: 'unreachable'; error: string };

export function App() {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('sessions');
  const [health, setHealth] = useState<HealthState>({ kind: 'loading' });

  const fetchHealth = useCallback(async () => {
    setHealth({ kind: 'loading' });
    try {
      const response = await fetch('/health', {
        headers: { Accept: 'application/json' }
      });
      const json: unknown = await response.json();
      const parsed = HealthResponseSchema.safeParse(json);
      if (!parsed.success) {
        setHealth({ kind: 'unreachable', error: 'Unexpected /health payload format' });
        return;
      }
      setHealth({ kind: 'loaded', data: parsed.data });
    } catch (err) {
      setHealth({
        kind: 'unreachable',
        error: err instanceof Error ? err.message : 'Backend unreachable'
      });
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
  }, [fetchHealth]);

  const currentTab = TABS.find((tab) => tab.id === activeTab) ?? TABS[0]!;

  return (
    <div className="wb-shell">
      <header className="wb-header">
        <div className="wb-brand">
          <span className="wb-badge">OFFLINE WORKBENCH</span>
          <h1>Deterministic DOM Replay</h1>
        </div>

        <div className="wb-health" data-testid="health-indicator">
          {health.kind === 'loading' && (
            <span className="status-pill status-neutral">Checking /health…</span>
          )}
          {health.kind === 'unreachable' && (
            <span className="status-pill status-error" title={health.error}>
              API Offline
            </span>
          )}
          {health.kind === 'loaded' && (
            <>
              <span
                className={`status-pill ${
                  health.data.status === 'ok' ? 'status-ok' : 'status-warn'
                }`}
              >
                API: {health.data.status.toUpperCase()}
              </span>
              <span
                className={`status-pill ${
                  health.data.services.postgres.ok ? 'status-ok' : 'status-error'
                }`}
                title={health.data.services.postgres.error ?? `${health.data.services.postgres.latencyMs}ms`}
              >
                PG: {health.data.services.postgres.ok ? 'UP' : 'DOWN'}
              </span>
              <span
                className={`status-pill ${
                  health.data.services.redis.ok ? 'status-ok' : 'status-error'
                }`}
                title={health.data.services.redis.error ?? `${health.data.services.redis.latencyMs}ms`}
              >
                Redis: {health.data.services.redis.ok ? 'UP' : 'DOWN'}
              </span>
            </>
          )}
          <button type="button" className="wb-refresh" onClick={() => void fetchHealth()}>
            Refresh
          </button>
        </div>
      </header>

      <nav className="wb-tabs" role="tablist" aria-label="Workbench Views">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`wb-tab ${activeTab === tab.id ? 'wb-tab-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main className="wb-main">
        <section className="wb-card" role="tabpanel" aria-label={currentTab.label}>
          <div className="wb-card-header">
            <h2>{currentTab.label}</h2>
            <span className="wb-milestone">{currentTab.milestone}</span>
          </div>
          <p className="wb-summary">{currentTab.summary}</p>
          <div className="wb-placeholder-box">
            <h3>Scaffolded View — Planned Capabilities</h3>
            <ul>
              {currentTab.plannedCapabilities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
