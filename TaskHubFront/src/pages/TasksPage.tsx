import { useEffect, useState } from 'react';
import {
  addComment, 
  deleteComment, 
  getCommentsByTaskId,
  updateComment, 
} from '../api/commentsApi';
import {
  getAllTasks,
  searchTasks,
  updateTaskStatus,
} from '../api/tasksApi';

import { TaskCard } from '../components/TaskCard';

import type {
  CommentRequest,
  CommentResponse,
  Role, 
  TaskResponse,
  TaskStatus,
} from '../types/model';

const STATUS_FILTERS: Array<'ALL' | TaskStatus> = [
  'ALL',
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];


interface TasksPageProps {
  currentUsername?: string | null;
  currentRole?: Role | null;
}


function canEditComment(
  comment: CommentResponse,
  currentUsername?: string | null
): boolean {
  if (!currentUsername) {
    return false;
  }
  return comment.authorUsername === currentUsername;
}


function canDeleteComment(
  comment: CommentResponse,
  currentUsername?: string | null,
  currentRole?: Role | null
): boolean {
  const isAuthor = Boolean(
    currentUsername && comment.authorUsername === currentUsername
  );
  const isPrivilegedRole =
    currentRole === 'ROLE_PM' || currentRole === 'ROLE_ADMIN';
  return isAuthor || isPrivilegedRole;
}


export function TasksPage({
  currentUsername = null,
  currentRole = null,
}: TasksPageProps) {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [selectedTask, setSelectedTask] =
    useState<TaskResponse | null>(null);

  const [statusFilter, setStatusFilter] =
    useState<'ALL' | TaskStatus>('ALL');

  const [categoryFilter, setCategoryFilter] =
    useState<string>('');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const [comments, setComments] = useState<CommentResponse[]>([]);
  const [newCommentContent, setNewCommentContent] =
    useState<string>('');

 
  const [isCommentsLoading, setIsCommentsLoading] =
    useState<boolean>(false);
  const [commentsError, setCommentsError] =
    useState<string | null>(null);
  const [isSubmittingComment, setIsSubmittingComment] =
    useState<boolean>(false);


  const [editingCommentId, setEditingCommentId] = useState<
    number | null
  >(null);
  const [editingContent, setEditingContent] =
    useState<string>('');
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  async function loadTasks() {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const trimmedCategory = categoryFilter.trim();

      const hasActiveFilters =
        statusFilter !== 'ALL' || trimmedCategory.length > 0;

      const data = hasActiveFilters
        ? await searchTasks({
            status:
              statusFilter !== 'ALL' ? statusFilter : undefined,
            category: trimmedCategory || undefined,
          })
        : await getAllTasks();

      setTasks(data);

      setSelectedTask((previous) => {
        if (!previous) return null;

        return data.find((task) => task.id === previous.id) ?? null;
      });
    } catch {
      setErrorMessage(
        'Nie udało się pobrać listy zadań. Sprawdź połączenie z backendem oraz autoryzację JWT.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks();
  }, [statusFilter, categoryFilter]);

 
  async function loadComments(taskId: number) {
    setIsCommentsLoading(true);
    setCommentsError(null);

    try {
      const data = await getCommentsByTaskId(taskId);
      setComments(data);
    } catch {
      setCommentsError(
        'Nie udało się pobrać komentarzy dla wybranego zadania.'
      );
    } finally {
      setIsCommentsLoading(false);
    }
  }

  
  useEffect(() => {
    if (!selectedTask) {
      setComments([]);
      setEditingCommentId(null);
      setEditingContent('');
      setCommentsError(null);
      return;
    }

    setEditingCommentId(null);
    setEditingContent('');
    void loadComments(selectedTask.id);
  }, [selectedTask?.id]);

  async function handleStatusChange(
    taskId: number,
    nextStatus: TaskStatus
  ) {
    setErrorMessage(null);

    try {
      const updated = await updateTaskStatus(taskId, nextStatus);

      setTasks((previousTasks) =>
        previousTasks.map((task) =>
          task.id === taskId ? updated : task
        )
      );

      setSelectedTask((previous) =>
        previous?.id === taskId ? updated : previous
      );
    } catch {
      setErrorMessage(
        `Nie udało się zmienić statusu zadania #${taskId} na ${nextStatus}.`
      );
    }
  }

  function handleSelectTask(task: TaskResponse) {
    setSelectedTask(task);
    setComments([]);
    setNewCommentContent('');
    setEditingCommentId(null);
    setEditingContent('');
    setCommentsError(null);
  }

  
  async function handleAddComment(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const payload: CommentRequest = {
      content: newCommentContent.trim(),
    };

    if (!payload.content || !selectedTask) {
      return;
    }

    setIsSubmittingComment(true);
    setCommentsError(null);

    try {
      const createdComment = await addComment(
        selectedTask.id,
        payload
      );

      setComments((previousComments) => [
        ...previousComments,
        createdComment,
      ]);

      setNewCommentContent('');
    } catch {
      setCommentsError(
        'Nie udało się dodać komentarza. Sprawdź treść (1–500 znaków) oraz zalogowanie JWT.'
      );
    } finally {
      setIsSubmittingComment(false);
    }
  }

  
  function handleStartEditComment(comment: CommentResponse) {
    if (!canEditComment(comment, currentUsername)) {
      return;
    }
    setCommentsError(null);
    setEditingCommentId(comment.id);
    setEditingContent(comment.content);
  }

 
  function handleCancelEditComment() {
    setEditingCommentId(null);
    setEditingContent('');
  }

  
  async function handleSaveEditComment(commentId: number) {
    const trimmed = editingContent.trim();
    if (!trimmed) {
      return;
    }

    const payload: CommentRequest = { content: trimmed };
    setIsSavingEdit(true);
    setCommentsError(null);

    try {
      const updatedComment = await updateComment(commentId, payload);

      setComments((previousComments) =>
        previousComments.map((item) =>
          item.id === commentId ? updatedComment : item
        )
      );

      handleCancelEditComment();
    } catch {
      setCommentsError(
        'Nie udało się zapisać zmian komentarza. Edytować może jedynie autor.'
      );
    } finally {
      setIsSavingEdit(false);
    }
  }

  
  async function handleDeleteComment(comment: CommentResponse) {
    if (!canDeleteComment(comment, currentUsername, currentRole)) {
      return;
    }

    setCommentsError(null);

    try {
      await deleteComment(comment.id);

      setComments((previousComments) =>
        previousComments.filter((item) => item.id !== comment.id)
      );

      if (editingCommentId === comment.id) {
        handleCancelEditComment();
      }
    } catch {
      setCommentsError(
        'Nie udało się usunąć komentarza. Wymagane uprawnienia autora, PM lub ADMIN.'
      );
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Zadania
          </h1>

          <p className="mt-1 text-sm text-slate-600">
            Przeglądaj zadania, filtruj je, zmieniaj statusy
            i sprawdzaj komentarze.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadTasks()}
          disabled={isLoading}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
        >
          {isLoading ? 'Odświeżanie...' : 'Odśwież listę'}
        </button>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Status:
          </span>

          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={[
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                statusFilter === status
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
              ].join(' ')}
            >
              {status === 'ALL' ? 'Wszystkie' : status}
            </button>
          ))}
        </div>

        <div className="w-full md:w-64">
          <label htmlFor="category-filter" className="sr-only">
            Filtruj po kategorii
          </label>

          <input
            id="category-filter"
            type="text"
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
            placeholder="Filtruj po kategorii..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {errorMessage}
        </div>
      )}

      <div
        className={
          selectedTask
            ? 'grid gap-6 lg:grid-cols-12'
            : 'space-y-4'
        }
      >
        <div
          className={
            selectedTask
              ? 'space-y-4 lg:col-span-7'
              : 'grid gap-4 md:grid-cols-2'
          }
        >
          {isLoading ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Ładowanie zadań...
            </div>
          ) : tasks.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Brak zadań spełniających wybrane kryteria.
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onStatusChange={handleStatusChange}
                onSelectTask={handleSelectTask}
                isSelected={selectedTask?.id === task.id}
              />
            ))
          )}
        </div>

        {selectedTask && (
          <aside className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Szczegóły zadania #{selectedTask.id}
                </p>

                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {selectedTask.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Zamknij
              </button>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Opis / rozwiązanie
              </h3>

              <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">
                {selectedTask.description ||
                  'Brak dodatkowego opisu dla tego zadania.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
              <div>
                <span className="text-slate-500">Status:</span>{' '}
                <strong className="font-semibold text-slate-800">
                  {selectedTask.status}
                </strong>
              </div>

              <div>
                <span className="text-slate-500">Priorytet:</span>{' '}
                <strong className="font-semibold text-slate-800">
                  {selectedTask.priority}
                </strong>
              </div>

              <div>
                <span className="text-slate-500">Przypisane do:</span>{' '}
                <strong className="font-semibold text-slate-800">
                  {selectedTask.assigneeUsername ?? 'Brak'}
                </strong>
              </div>

              <div>
                <span className="text-slate-500">Kategoria:</span>{' '}
                <strong className="font-semibold text-slate-800">
                  {selectedTask.category ?? 'Brak'}
                </strong>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Komentarze ({comments.length})
              </h3>

             
              {commentsError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                >
                  {commentsError}
                </div>
              )}

              <div className="space-y-2.5">
                
                {isCommentsLoading ? (
                  <p className="text-xs text-slate-500">
                    Ładowanie komentarzy...
                  </p>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Brak komentarzy do wyświetlenia.
                  </p>
                ) : (
                  comments.map((comment) => {
                    const allowEdit = canEditComment(
                      comment,
                      currentUsername
                    );
                    const allowDelete = canDeleteComment(
                      comment,
                      currentUsername,
                      currentRole
                    );
                    const isEditingThis =
                      editingCommentId === comment.id;

                    return (
                      <div
                        key={comment.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <strong className="font-semibold text-slate-800">
                            {comment.authorUsername}
                          </strong>

                          <span>
                            {new Date(
                              comment.createdAt
                            ).toLocaleString('pl-PL')}
                          </span>
                        </div>

                        {isEditingThis ? (
                          <div className="mt-2 space-y-2">
                            <textarea
                              rows={2}
                              maxLength={500}
                              value={editingContent}
                              onChange={(event) =>
                                setEditingContent(event.target.value)
                              }
                              className="w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={
                                  isSavingEdit ||
                                  !editingContent.trim()
                                }
                                onClick={() =>
                                  void handleSaveEditComment(
                                    comment.id
                                  )
                                }
                                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isSavingEdit
                                  ? 'Zapisywanie...'
                                  : 'Zapisz'}
                              </button>

                              <button
                                type="button"
                                disabled={isSavingEdit}
                                onClick={handleCancelEditComment}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Anuluj
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">
                              {comment.content}
                            </p>

                            {(allowEdit || allowDelete) && (
                              <div className="mt-2.5 flex items-center gap-2 border-t border-slate-200/70 pt-2">
                                {allowEdit && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleStartEditComment(comment)
                                    }
                                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    Edytuj
                                  </button>
                                )}

                                {allowDelete && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeleteComment(comment)
                                    }
                                    className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                  >
                                    Usuń
                                  </button>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

             
              <form
                onSubmit={(event) => void handleAddComment(event)}
                className="space-y-2 pt-1"
              >
                <label
                  htmlFor="comment-input"
                  className="sr-only"
                >
                  Treść komentarza
                </label>

                <textarea
                  id="comment-input"
                  rows={2}
                  maxLength={500}
                  value={newCommentContent}
                  onChange={(event) =>
                    setNewCommentContent(event.target.value)
                  }
                  placeholder="Napisz komentarz lub notatkę o rozwiązaniu..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={
                    isSubmittingComment || !newCommentContent.trim()
                  }
                  className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmittingComment
                    ? 'Dodawanie...'
                    : 'Dodaj komentarz'}
                </button>
              </form>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}