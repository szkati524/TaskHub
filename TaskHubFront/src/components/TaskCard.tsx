import type { TaskPriority, TaskResponse, TaskStatus } from '../types/model';

const TASK_STATUSES: TaskStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

interface TaskCardProps {
  task: TaskResponse;
  onStatusChange: (taskId: number, nextStatus: TaskStatus) => Promise<void> | void;
  onSelectTask?: (task: TaskResponse) => void;
  isSelected?: boolean;
}

function getPriorityBadgeClass(priority: TaskPriority): string {
  switch (priority) {
    case 'CRITICAL':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    case 'HIGH':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'MEDIUM':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'LOW':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getStatusBadgeClass(status: TaskStatus): string {
  switch (status) {
    case 'OPEN':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'IN_PROGRESS':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'RESOLVED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'CLOSED':
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function TaskCard({
  task,
  onStatusChange,
  onSelectTask,
  isSelected = false,
}: TaskCardProps) {
  return (
    <article
      className={[
        'rounded-xl border bg-white p-5 shadow-xs transition-all',
        isSelected
          ? 'border-indigo-500 ring-2 ring-indigo-500/20'
          : 'border-slate-200 hover:border-slate-300',
      ].join(' ')}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(task.status)}`}
          >
            {task.status}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(task.priority)}`}
          >
            {task.priority}
          </span>
          {task.category && (
            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {task.category}
            </span>
          )}
        </div>
        <span className="text-xs font-medium text-slate-400">#{task.id}</span>
      </div>

      <h3 className="mt-3 text-lg font-semibold text-slate-900">{task.title}</h3>

      {task.description ? (
        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{task.description}</p>
      ) : (
        <p className="mt-1.5 text-sm italic text-slate-400">Brak opisu zadania.</p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
    
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div>
            Przypisane do:{' '}
            <strong className="font-semibold text-slate-700">
              {task.assigneeUsername ?? 'Nieprzypisane'}
            </strong>
          </div>
          <div>
            Utworzył:{' '}
            <strong className="font-semibold text-slate-700">
              {task.reporterUsername ?? 'Brak'}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor={`status-select-${task.id}`}>
            Zmień status zadania #{task.id}
          </label>
          <select
            id={`status-select-${task.id}`}
            value={task.status}
            onChange={(e) => void onStatusChange(task.id, e.target.value as TaskStatus)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {TASK_STATUSES.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>

          {onSelectTask && (
            <button
              type="button"
              onClick={() => onSelectTask(task)}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-600"
            >
              Szczegóły i komentarze
            </button>
          )}
        </div>
      </div>
    </article>
  );
}