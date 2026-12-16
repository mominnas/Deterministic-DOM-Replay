import { useMemo, useState, type FormEvent } from 'react';

type TaskStatus = 'todo' | 'in_progress' | 'done';
type TaskPriority = 'low' | 'medium' | 'high';
type FilterOption = 'all' | TaskStatus;

interface TaskItem {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  points: number;
}

const INITIAL_TASKS: TaskItem[] = [
  {
    id: 'TASK-101',
    title: 'Freeze deterministic typography scale',
    status: 'done',
    priority: 'high',
    assignee: 'A. Lin',
    points: 3
  },
  {
    id: 'TASK-102',
    title: 'Audit responsive metric grid breakpoints',
    status: 'in_progress',
    priority: 'high',
    assignee: 'M. Patel',
    points: 5
  },
  {
    id: 'TASK-103',
    title: 'Verify modal focus trap and overlay contrast',
    status: 'todo',
    priority: 'medium',
    assignee: 'S. Chen',
    points: 2
  },
  {
    id: 'TASK-104',
    title: 'Document compact table row spacing rules',
    status: 'todo',
    priority: 'low',
    assignee: 'R. Gomez',
    points: 2
  }
];

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: 'todo'
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'Todo',
  in_progress: 'In Progress',
  done: 'Done'
};

export function App() {
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [filter, setFilter] = useState<FilterOption>('all');
  const [compact, setCompact] = useState(false);
  const [darkTheme, setDarkTheme] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nextNumericId, setNextNumericId] = useState(105);

  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newAssignee, setNewAssignee] = useState('K. Novak');

  const metrics = useMemo(() => {
    const total = tasks.length;
    const doneCount = tasks.filter((task) => task.status === 'done').length;
    const inProgressCount = tasks.filter((task) => task.status === 'in_progress').length;
    const totalPoints = tasks.reduce((sum, task) => sum + task.points, 0);
    const completedPoints = tasks
      .filter((task) => task.status === 'done')
      .reduce((sum, task) => sum + task.points, 0);
    const completionRate = total === 0 ? 0 : Math.round((doneCount / total) * 100);

    return {
      total,
      doneCount,
      inProgressCount,
      totalPoints,
      completedPoints,
      completionRate
    };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    if (filter === 'all') {
      return tasks;
    }
    return tasks.filter((task) => task.status === filter);
  }, [tasks, filter]);

  function handleCycleStatus(id: string) {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, status: NEXT_STATUS[task.status] } : task
      )
    );
  }

  function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      return;
    }

    const created: TaskItem = {
      id: `TASK-${nextNumericId}`,
      title: trimmedTitle,
      status: 'todo',
      priority: newPriority,
      assignee: newAssignee.trim() || 'Unassigned',
      points: newPriority === 'high' ? 5 : newPriority === 'medium' ? 3 : 1
    };

    setTasks((prev) => [...prev, created]);
    setNextNumericId((prev) => prev + 1);
    setNewTitle('');
    setNewPriority('medium');
    setIsModalOpen(false);
  }

  return (
    <div
      className={`demo-app ${darkTheme ? 'theme-dark' : 'theme-light'} ${
        compact ? 'density-compact' : 'density-comfortable'
      }`}
      data-testid="demo-app-root"
    >
      <header className="demo-header">
        <div>
          <p className="demo-eyebrow">SYNTHETIC TARGET APP</p>
          <h1>PulseBoard Task &amp; Metrics</h1>
        </div>

        <div className="demo-controls">
          <button
            type="button"
            className="demo-btn demo-btn-secondary"
            aria-pressed={compact}
            data-testid="toggle-compact"
            onClick={() => setCompact((prev) => !prev)}
          >
            {compact ? 'Comfortable View' : 'Compact View'}
          </button>

          <button
            type="button"
            className="demo-btn demo-btn-secondary"
            aria-pressed={darkTheme}
            data-testid="toggle-theme"
            onClick={() => setDarkTheme((prev) => !prev)}
          >
            {darkTheme ? 'Light Theme' : 'Dark Theme'}
          </button>

          <button
            type="button"
            className="demo-btn demo-btn-primary"
            data-testid="open-new-task-modal"
            onClick={() => setIsModalOpen(true)}
          >
            + New Task
          </button>
        </div>
      </header>

      <main className="demo-main">
        <section className="metrics-grid" aria-label="Sprint Metrics" data-testid="metrics-grid">
          <article className="metric-card" data-testid="metric-total-tasks">
            <span className="metric-label">Total Tasks</span>
            <strong className="metric-value">{metrics.total}</strong>
            <span className="metric-sub">{metrics.totalPoints} story points</span>
          </article>

          <article className="metric-card" data-testid="metric-in-progress">
            <span className="metric-label">In Progress</span>
            <strong className="metric-value">{metrics.inProgressCount}</strong>
            <span className="metric-sub">Active sprint items</span>
          </article>

          <article className="metric-card" data-testid="metric-completed">
            <span className="metric-label">Completed</span>
            <strong className="metric-value">{metrics.doneCount}</strong>
            <span className="metric-sub">{metrics.completedPoints} points closed</span>
          </article>

          <article className="metric-card" data-testid="metric-completion-rate">
            <span className="metric-label">Completion Rate</span>
            <strong className="metric-value">{metrics.completionRate}%</strong>
            <div className="progress-track" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ width: `${metrics.completionRate}%` }}
              />
            </div>
          </article>
        </section>

        <section className="board-section" aria-label="Task Board">
          <div className="board-toolbar">
            <h2>Sprint Tasks</h2>
            <div className="filter-group" role="group" aria-label="Filter tasks by status">
              {(['all', 'todo', 'in_progress', 'done'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  data-testid={`filter-${option}`}
                  className={`filter-pill ${filter === option ? 'filter-pill-active' : ''}`}
                  onClick={() => setFilter(option)}
                >
                  {option === 'all' ? 'All' : STATUS_LABEL[option]}
                </button>
              ))}
            </div>
          </div>

          <div className="task-list" data-testid="task-list">
            {visibleTasks.length === 0 ? (
              <p className="empty-state">No tasks match the selected status filter.</p>
            ) : (
              visibleTasks.map((task) => (
                <article
                  key={task.id}
                  className="task-card"
                  data-testid={`task-card-${task.id}`}
                >
                  <div className="task-card-main">
                    <div className="task-meta-row">
                      <span className="task-id">{task.id}</span>
                      <span className={`priority-badge priority-${task.priority}`}>
                        {task.priority}
                      </span>
                    </div>
                    <h3 className="task-title">{task.title}</h3>
                    <p className="task-assignee">
                      Assignee: {task.assignee} · {task.points} pts
                    </p>
                  </div>

                  <div className="task-card-actions">
                    <span className={`status-badge status-${task.status}`}>
                      {STATUS_LABEL[task.status]}
                    </span>
                    <button
                      type="button"
                      className="demo-btn demo-btn-secondary"
                      data-testid={`cycle-status-${task.id}`}
                      onClick={() => handleCycleStatus(task.id)}
                    >
                      Advance Status
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      {isModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-task-modal-title"
          data-testid="new-task-modal"
        >
          <div className="modal-panel">
            <h2 id="new-task-modal-title">Create Deterministic Task</h2>
            <form className="modal-form" onSubmit={handleCreateTask}>
              <label className="form-field">
                <span>Task Title</span>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Snapshot sticky header scroll offset"
                  data-testid="task-title-input"
                />
              </label>

              <label className="form-field">
                <span>Priority</span>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                  data-testid="task-priority-select"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>

              <label className="form-field">
                <span>Assignee</span>
                <input
                  type="text"
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                  data-testid="task-assignee-input"
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="demo-btn demo-btn-secondary"
                  data-testid="cancel-task-modal"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="demo-btn demo-btn-primary"
                  data-testid="submit-new-task"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
