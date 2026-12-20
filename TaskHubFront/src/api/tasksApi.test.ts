import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './axios';
import {
  createTask,
  deleteTask,
  getAllTasks,
  getTaskById,
  searchTasks,
  updateTask,
  updateTaskStatus,
  type SearchTasksParams,
} from './tasksApi';
import type { TaskRequest, TaskResponse, TaskStatus } from '../types/model';

vi.mock('./axios', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

const sampleTask: TaskResponse = {
  id: 10,
  title: 'Napisać testy dla tasksApi',
  description: 'Pokryć CRUD, PATCH statusu i search',
  status: 'OPEN',
  priority: 'HIGH',
  category: 'Testing',
  assigneeId: 2, 
  assigneeUsername: 'jan_kowalski',
  reporterUsername: 'anna_nowak',
  createdAt: '2026-12-20T10:00:00',
  updatedAt: '2026-12-20T10:00:00',
};

describe('tasksApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getAllTasks wysyła GET na /tasks i zwraca tablicę zadań', async () => {
    const mockTasks: TaskResponse[] = [sampleTask];
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockTasks });

    const result = await getAllTasks();

    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith('/tasks');
    expect(result).toEqual(mockTasks);
  });

  it('getTaskById wysyła GET na /tasks/{id} i zwraca zadanie', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: sampleTask });

    const result = await getTaskById(10);

    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith('/tasks/10');
    expect(result).toEqual(sampleTask);
  });

  it('createTask wysyła POST na /tasks z payloadem i zwraca utworzone zadanie', async () => {
    const payload: TaskRequest = {
      title: 'Nowe zadanie',
      description: 'Opis nowego zadania',
      priority: 'MEDIUM', 
      category: 'Backend',
      assigneeId: 2,
    };
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: sampleTask });

    const result = await createTask(payload);

    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith('/tasks', payload);
    expect(result).toEqual(sampleTask);
  });

  it('updateTask wysyła PUT na /tasks/{id} z payloadem i zwraca zaktualizowane zadanie', async () => {
    const payload: TaskRequest = {
      title: 'Zaktualizowane zadanie',
      description: 'Nowy opis',
      priority: 'HIGH', 
      category: 'Frontend',
      assigneeId: 3,
    };
    const updatedTask: TaskResponse = { ...sampleTask, title: 'Zaktualizowane zadanie', status: 'IN_PROGRESS' };
    vi.mocked(apiClient.put).mockResolvedValueOnce({ data: updatedTask });

    const result = await updateTask(10, payload);

    expect(apiClient.put).toHaveBeenCalledTimes(1);
    expect(apiClient.put).toHaveBeenCalledWith('/tasks/10', payload);
    expect(result).toEqual(updatedTask);
  });

  it('updateTaskStatus wysyła PATCH na /tasks/{id}/status z null jako body i params.status', async () => {
    const newStatus: TaskStatus = 'RESOLVED';
    const updatedTask: TaskResponse = { ...sampleTask, status: newStatus };
    vi.mocked(apiClient.patch).mockResolvedValueOnce({ data: updatedTask });

    const result = await updateTaskStatus(10, newStatus);

    expect(apiClient.patch).toHaveBeenCalledTimes(1);
    expect(apiClient.patch).toHaveBeenCalledWith('/tasks/10/status', null, {
      params: { status: 'RESOLVED' },
    });
    expect(result).toEqual(updatedTask);
  });

  it('searchTasks wysyła GET na /tasks/search z obiektami params', async () => {
    const params: SearchTasksParams = {
      status: 'CLOSED',
      category: 'Testing',
      createdAfter: '2026-12-01T00:00:00',
    };
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: [sampleTask] });

    const result = await searchTasks(params);

    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith('/tasks/search', { params });
    expect(result).toEqual([sampleTask]);
  });

  it('deleteTask wysyła DELETE na /tasks/{id}', async () => {
    vi.mocked(apiClient.delete).mockResolvedValueOnce({ data: undefined });

    await expect(deleteTask(10)).resolves.toBeUndefined();

    expect(apiClient.delete).toHaveBeenCalledTimes(1);
    expect(apiClient.delete).toHaveBeenCalledWith('/tasks/10');
  });

  it('getTaskById przepuszcza błąd, gdy żądanie się nie powiedzie', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Not Found'));

    await expect(getTaskById(999)).rejects.toThrow('Not Found');
  });
});