import { beforeEach, describe, expect, it, vi } from 'vitest'; 
import { apiClient } from './axios'; 
import { 
  addComment, 
  deleteComment, 
  getCommentsByTaskId, 
  updateComment, 
} from './commentsApi'; 
import type { CommentRequest, CommentResponse } from '../types/model'; 

vi.mock('./axios', () => ({ 
  apiClient: { 
    get: vi.fn(), 
    post: vi.fn(), 
    put: vi.fn(), 
    delete: vi.fn(), 
  },
}));

describe('commentsApi', () => { 
  beforeEach(() => { 
    vi.clearAllMocks(); 
  });

  it('getCommentsByTaskId wysyła GET na /tasks/{taskId}/comments i zwraca listę komentarzy', async () => { 
    const taskId = 42; 
    const mockComments: CommentResponse[] = [ 
      {
        id: 1, 
        content: 'Pierwszy komentarz', 
        authorUsername: 'jan_kowalski', 
        createdAt: '2026-12-20T10:00:00', 
      },
    ];

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockComments }); 

    const result = await getCommentsByTaskId(taskId); 

    expect(apiClient.get).toHaveBeenCalledTimes(1); 
    expect(apiClient.get).toHaveBeenCalledWith('/tasks/42/comments'); 
    expect(result).toEqual(mockComments); 
  });

  it('addComment wysyła POST na /tasks/{taskId}/comments z payloadem i zwraca utworzony komentarz', async () => { 
    const taskId = 7; 
    const payload: CommentRequest = { content: 'Nowy komentarz testowy' }; 
    const mockCreated: CommentResponse = { 
      id: 15, 
      content: 'Nowy komentarz testowy', 
      authorUsername: 'anna_nowak', 
      createdAt: '2026-12-20T11:15:00', 
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockCreated }); 

    const result = await addComment(taskId, payload); 

    expect(apiClient.post).toHaveBeenCalledTimes(1); 
    expect(apiClient.post).toHaveBeenCalledWith('/tasks/7/comments', payload); 
    expect(result).toEqual(mockCreated); 
  });

  it('updateComment wysyła PUT na /tasks/comments/{commentId} z payloadem i zwraca zaktualizowany komentarz', async () => { 
    const commentId = 99; 
    const payload: CommentRequest = { content: 'Poprawiona treść' }; 
    const mockUpdated: CommentResponse = { 
      id: 99, 
      content: 'Poprawiona treść', 
      authorUsername: 'jan_kowalski', 
      createdAt: '2026-12-20T10:00:00', 
    };

    vi.mocked(apiClient.put).mockResolvedValueOnce({ data: mockUpdated }); 

    const result = await updateComment(commentId, payload); 

    expect(apiClient.put).toHaveBeenCalledTimes(1); 
    expect(apiClient.put).toHaveBeenCalledWith('/tasks/comments/99', payload); 
    expect(result).toEqual(mockUpdated); 
  });

  it('deleteComment wysyła DELETE na /tasks/comments/{commentId}', async () => { 
    const commentId = 55; 

    vi.mocked(apiClient.delete).mockResolvedValueOnce({ data: undefined }); 

    await expect(deleteComment(commentId)).resolves.toBeUndefined(); 

    expect(apiClient.delete).toHaveBeenCalledTimes(1); 
    expect(apiClient.delete).toHaveBeenCalledWith('/tasks/comments/55'); 
  });

  it('getCommentsByTaskId przepuszcza błąd, gdy żądanie się nie powiedzie', async () => { 
    const error = new Error('Network Error'); 
    vi.mocked(apiClient.get).mockRejectedValueOnce(error); 

    await expect(getCommentsByTaskId(1)).rejects.toThrow('Network Error');
  });
});