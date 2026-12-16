import { useEffect, useState } from 'react'; 
import { addComment, deleteComment, getCommentsByTaskId, updateComment } from '../api/commentsApi'; 
import type { CommentRequest, CommentResponse, Role } from '../types/model'; 

interface TaskCommentsSectionProps { 
  taskId: number; 
  currentUsername?: string | null; 
  currentRole?: Role | null; 
} 

function canEditComment(comment: CommentResponse, currentUsername?: string | null): boolean { 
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
  const isAuthor = Boolean(currentUsername && comment.authorUsername === currentUsername); 
  const isPrivilegedStaff = currentRole === 'ROLE_PM' || currentRole === 'ROLE_ADMIN'; 
  return isAuthor || isPrivilegedStaff; 
} 

export function TaskCommentsSection({ 
  taskId, 
  currentUsername = null, 
  currentRole = null, 
}: TaskCommentsSectionProps) { 
  const [comments, setComments] = useState<CommentResponse[]>([]); 
  const [isLoading, setIsLoading] = useState<boolean>(true); 
  const [errorMessage, setErrorMessage] = useState<string | null>(null); 

 
  const [newContent, setNewContent] = useState<string>(''); 
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false); 

  
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null); 
  const [editingContent, setEditingContent] = useState<string>(''); 
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false); 

  async function loadComments() { 
    setIsLoading(true); 
    setErrorMessage(null); 

    try { 
      const data = await getCommentsByTaskId(taskId); 
      setComments(data); 
    } catch { 
      setErrorMessage('Nie udało się pobrać komentarzy dla tego zadania.');
    } finally { 
      setIsLoading(false); 
    } 
  } 

  useEffect(() => { 
    setEditingCommentId(null); 
    setEditingContent(''); 
    void loadComments(); 
    
  }, [taskId]); 

  async function handleCreateComment(event: React.FormEvent<HTMLFormElement>) { 
    event.preventDefault(); 

    const trimmed = newContent.trim(); 
    if (!trimmed) { 
      return; 
    } 

    const payload: CommentRequest = { content: trimmed };
    setIsSubmitting(true); 
    setErrorMessage(null); 

    try { 
      const created = await addComment(taskId, payload); 
      setComments((prev) => [...prev, created]); 
      setNewContent(''); 
    } catch { 
      setErrorMessage('Nie udało się dodać komentarza. Sprawdź treść (1-500 znaków) oraz zalogowanie.'); 
    } finally { 
      setIsSubmitting(false); 
    } 
  } 

  function startEditing(comment: CommentResponse) { 
    if (!canEditComment(comment, currentUsername)) { 
      return; 
    } 
    setErrorMessage(null); 
    setEditingCommentId(comment.id); 
    setEditingContent(comment.content); 
  } 

  function cancelEditing() { 
    setEditingCommentId(null); 
    setEditingContent(''); 
  } 

  async function handleSaveEdit(commentId: number) { 
    const trimmed = editingContent.trim(); 
    if (!trimmed) { 
      return; 
    } 

    const payload: CommentRequest = { content: trimmed }; 
    setIsSavingEdit(true); 
    setErrorMessage(null); 

    try { 
      const updated = await updateComment(commentId, payload); 
      setComments((prev) => 
        prev.map((item) => (item.id === commentId ? updated : item)) 
      ); 
      cancelEditing(); 
    } catch { 
      setErrorMessage('Nie udało się zaktualizować komentarza. Edytować może jedynie autor.'); 
    } finally { 
      setIsSavingEdit(false); 
    } 
  } 

  async function handleDeleteComment(comment: CommentResponse) {
    if (!canDeleteComment(comment, currentUsername, currentRole)) { 
      return; 
    } 

    setErrorMessage(null); 

    try { 
      await deleteComment(comment.id); 
      setComments((prev) => prev.filter((item) => item.id !== comment.id)); 
      if (editingCommentId === comment.id) { 
        cancelEditing(); 
      } 
    } catch { 
      setErrorMessage('Nie udało się usunąć komentarza. Wymagane uprawnienia autora, PM lub ADMIN.'); 
    } 
  } 

  return ( 
    <div className="space-y-4 border-t border-slate-100 pt-4"> 
      <div className="flex items-center justify-between gap-2"> 
        <h3 className="text-sm font-semibold text-slate-900">Komentarze ({comments.length})</h3> 
        {!currentUsername && ( 
          <span className="text-[11px] text-amber-700"> 
            Brak aktywnego użytkownika — przyciski edycji/usuwania wymagają `currentUsername` lub roli.
          </span>
        )}
      </div>

      {errorMessage && ( 
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"> 
          {errorMessage} 
        </div>
      )}

      {isLoading ? ( 
        <p className="text-xs text-slate-500">Ładowanie komentarzy...</p> 
      ) : comments.length === 0 ? ( 
        <p className="text-xs text-slate-500">Brak komentarzy dla tego zadania.</p> 
      ) : ( 
        <div className="space-y-2.5"> 
          {comments.map((comment) => { 
            const allowEdit = canEditComment(comment, currentUsername); 
            const allowDelete = canDeleteComment(comment, currentUsername, currentRole); 
            const isEditingThis = editingCommentId === comment.id; 

            return ( 
              <div key={comment.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"> 
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">  
                  <div className="flex items-center gap-2"> 
                    <strong className="font-semibold text-slate-800">{comment.authorUsername}</strong>  
                    {currentUsername && comment.authorUsername === currentUsername && (
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700"> 
                        Ty
                      </span>
                    )}
                  </div>
                  <span>{new Date(comment.createdAt).toLocaleString('pl-PL')}</span> 
                </div>

                {isEditingThis ? ( 
                  <div className="mt-2.5 space-y-2"> 
                    <textarea 
                      rows={2} 
                      maxLength={500} 
                      value={editingContent} 
                      onChange={(e) => setEditingContent(e.target.value)} 
                      className="w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none" 
                    />
                    <div className="flex items-center gap-2"> 
                      <button 
                        type="button" 
                        disabled={isSavingEdit || !editingContent.trim()} 
                        onClick={() => void handleSaveEdit(comment.id)} 
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50" 
                      >
                        {isSavingEdit ? 'Zapisywanie...' : 'Zapisz'} 
                      </button>
                      <button 
                        type="button" 
                        disabled={isSavingEdit}
                        onClick={cancelEditing} 
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100" 
                      >
                        Anuluj 
                      </button>
                    </div>
                  </div>
                ) : ( 
                  <>
                    <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{comment.content}</p> 

                    {(allowEdit || allowDelete) && ( 
                      <div className="mt-2.5 flex items-center gap-2 border-t border-slate-200/70 pt-2"> 
                        {allowEdit && ( 
                          <button 
                            type="button" 
                            onClick={() => startEditing(comment)} 
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100" 
                          >
                            Edytuj 
                          </button>
                        )}
                        {allowDelete && ( 
                          <button 
                            type="button" 
                            onClick={() => void handleDeleteComment(comment)} 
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
          })}
        </div>
      )}

     
      <form onSubmit={(e) => void handleCreateComment(e)} className="space-y-2 pt-1"> 
        <label htmlFor={`new-comment-${taskId}`} className="sr-only"> 
          Dodaj komentarz 
        </label>
        <textarea 
          id={`new-comment-${taskId}`} 
          rows={2} 
          maxLength={500} 
          value={newContent} 
          onChange={(e) => setNewContent(e.target.value)} 
          placeholder="Dodaj komentarz do zadania (1–500 znaków)..." 
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none" 
        />
        <div className="flex items-center justify-between gap-2"> 
          <span className="text-[11px] text-slate-400">{newContent.length}/500</span> 
          <button 
            type="submit" 
            disabled={isSubmitting || !newContent.trim()} 
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50" 
          >
            {isSubmitting ? 'Dodawanie...' : 'Dodaj komentarz'} 
          </button>
        </div>
      </form>
    </div>
  ); 
} 