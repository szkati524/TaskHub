import { beforeEach, describe, expect, it, vi } from 'vitest'; 
import { fireEvent, render, screen, waitFor } from '@testing-library/react'; 
import { TaskCommentsSection } from './TaskCommentsSection'; 
import { 
  addComment,
  deleteComment,
  getCommentsByTaskId,
  updateComment,
} from '../api/commentsApi';
import type { CommentResponse } from '../types/model'; 

vi.mock('../api/commentsApi', () => ({ 
  getCommentsByTaskId: vi.fn(), 
  addComment: vi.fn(), 
  updateComment: vi.fn(), 
  deleteComment: vi.fn(), 
}));

const sampleComments: CommentResponse[] = [ 
  {
    id: 1,
    content: 'Komentarz Jana',
    authorUsername: 'jan_kowalski',
    createdAt: '2026-12-20T10:00:00',
  },
  {
    id: 2,
    content: 'Komentarz Anny',
    authorUsername: 'anna_nowak',
    createdAt: '2026-12-20T11:00:00',
  },
];

describe('TaskCommentsSection', () => { 
  beforeEach(() => { 
    vi.clearAllMocks(); 
  });

  it('pobiera i wyświetla komentarze oraz oznacza własny komentarz plakietką Ty', async () => { 
    vi.mocked(getCommentsByTaskId).mockResolvedValueOnce(sampleComments); 

    render( 
      <TaskCommentsSection
        taskId={5}
        currentUsername="jan_kowalski"
        currentRole="ROLE_EMPLOYEE"
      />
    );

    expect(screen.getByText('Ładowanie komentarzy...')).toBeInTheDocument(); 

    expect(await screen.findByText('Komentarz Jana')).toBeInTheDocument(); 
    expect(screen.getByText('Komentarz Anny')).toBeInTheDocument(); 
    expect(screen.getByText('Komentarze (2)')).toBeInTheDocument(); 
    expect(screen.getByText('Ty')).toBeInTheDocument();

    expect(getCommentsByTaskId).toHaveBeenCalledTimes(1); 
    expect(getCommentsByTaskId).toHaveBeenCalledWith(5); 

    const editButtons = screen.getAllByRole('button', { name: 'Edytuj' }); 
    const deleteButtons = screen.getAllByRole('button', { name: 'Usuń' });
    expect(editButtons).toHaveLength(1); 
    expect(deleteButtons).toHaveLength(1); 
  });

  it('pozwala administratorowi usuwać cudze komentarze, ale nie pozwala ich edytować', async () => { 
    vi.mocked(getCommentsByTaskId).mockResolvedValueOnce(sampleComments); 

    render( 
      <TaskCommentsSection
        taskId={5}
        currentUsername="admin_user"
        currentRole="ROLE_ADMIN"
      />
    );

    await screen.findByText('Komentarz Jana'); 

    expect(screen.queryByRole('button', { name: 'Edytuj' })).not.toBeInTheDocument(); 
    expect(screen.getAllByRole('button', { name: 'Usuń' })).toHaveLength(2); 
  });

  it('wyświetla komunikat o braku komentarzy i ostrzeżenie bez aktywnego użytkownika', async () => { 
    vi.mocked(getCommentsByTaskId).mockResolvedValueOnce([]); 

    render(<TaskCommentsSection taskId={8} />); 

    expect(await screen.findByText('Brak komentarzy dla tego zadania.')).toBeInTheDocument(); 
    expect(screen.getByText(/Brak aktywnego użytkownika/i)).toBeInTheDocument(); 
  });

  it('wyświetla alert, gdy pobieranie komentarzy zakończy się błędem', async () => { 
    vi.mocked(getCommentsByTaskId).mockRejectedValueOnce(new Error('500')); 

    render(<TaskCommentsSection taskId={5} currentUsername="jan_kowalski" />); 

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się pobrać komentarzy dla tego zadania.'); 
  });

  it('dodaje nowy komentarz, aktualizuje listę i czyści pole tekstowe', async () => { 
    vi.mocked(getCommentsByTaskId).mockResolvedValueOnce([]); 
    const created: CommentResponse = { 
      id: 10,
      content: 'Nowy komentarz w teście',
      authorUsername: 'jan_kowalski',
      createdAt: '2026-12-20T12:00:00',
    };
    vi.mocked(addComment).mockResolvedValueOnce(created); 

    render(<TaskCommentsSection taskId={5} currentUsername="jan_kowalski" />); 

    await screen.findByText('Brak komentarzy dla tego zadania.'); 

    const textarea = screen.getByLabelText('Dodaj komentarz'); 
    const submitButton = screen.getByRole('button', { name: 'Dodaj komentarz' });

    expect(submitButton).toBeDisabled(); 

    fireEvent.change(textarea, { target: { value: '  Nowy komentarz w teście  ' } }); 
    expect(submitButton).not.toBeDisabled(); 

    fireEvent.click(submitButton); 

    await waitFor(() => { 
      expect(addComment).toHaveBeenCalledWith(5, { content: 'Nowy komentarz w teście' }); 
    });

    expect(await screen.findByText('Nowy komentarz w teście')).toBeInTheDocument(); 
    expect(screen.getByText('Komentarze (1)')).toBeInTheDocument(); 
    expect(textarea).toHaveValue(''); 
  });

  it('edytuje własny komentarz i zapisuje zmiany przez updateComment', async () => { 
    vi.mocked(getCommentsByTaskId).mockResolvedValueOnce([sampleComments[0]]); 
    const updated: CommentResponse = { 
      ...sampleComments[0],
      content: 'Poprawiony komentarz Jana',
    };
    vi.mocked(updateComment).mockResolvedValueOnce(updated); 

    render(<TaskCommentsSection taskId={5} currentUsername="jan_kowalski" />); 

    await screen.findByText('Komentarz Jana'); 

    fireEvent.click(screen.getByRole('button', { name: 'Edytuj' })); 

    const editTextarea = screen.getByDisplayValue('Komentarz Jana'); 
    fireEvent.change(editTextarea, { target: { value: 'Poprawiony komentarz Jana' } }); 
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' })); 

    await waitFor(() => { 
      expect(updateComment).toHaveBeenCalledWith(1, { content: 'Poprawiony komentarz Jana' }); 
    });

    expect(await screen.findByText('Poprawiony komentarz Jana')).toBeInTheDocument(); 
    expect(screen.queryByRole('button', { name: 'Zapisz' })).not.toBeInTheDocument(); 
  });

  it('usuwa komentarz i aktualizuje licznik', async () => { 
    vi.mocked(getCommentsByTaskId).mockResolvedValueOnce([sampleComments[0]]); 
    vi.mocked(deleteComment).mockResolvedValueOnce(undefined); 

    render(<TaskCommentsSection taskId={5} currentUsername="jan_kowalski" />); 

    await screen.findByText('Komentarz Jana'); 

    fireEvent.click(screen.getByRole('button', { name: 'Usuń' }));

    await waitFor(() => { 
      expect(deleteComment).toHaveBeenCalledWith(1); 
      expect(screen.queryByText('Komentarz Jana')).not.toBeInTheDocument(); 
    });

    expect(screen.getByText('Komentarze (0)')).toBeInTheDocument(); 
  });

  it('przeładowuje komentarze po zmianie taskId', async () => { 
    vi.mocked(getCommentsByTaskId)
      .mockResolvedValueOnce([sampleComments[0]]) 
      .mockResolvedValueOnce([sampleComments[1]]); 

    const { rerender } = render(<TaskCommentsSection taskId={1} currentUsername="jan_kowalski" />); 

    expect(await screen.findByText('Komentarz Jana')).toBeInTheDocument(); 

    rerender(<TaskCommentsSection taskId={2} currentUsername="jan_kowalski" />); 

    expect(await screen.findByText('Komentarz Anny')).toBeInTheDocument(); 
    expect(getCommentsByTaskId).toHaveBeenLastCalledWith(2); 
  });
});