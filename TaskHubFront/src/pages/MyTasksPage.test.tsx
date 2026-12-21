import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MyTasksPage } from './MyTasksPage';
import { getAllTasks, updateTaskStatus } from '../api/tasksApi';
import { useAuth } from '../context/AuthContext';
import type { TaskResponse } from '../types/model';

vi.mock('../api/tasksApi', () => ({
  getAllTasks: vi.fn(),
  updateTaskStatus: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const sampleTasks: TaskResponse[] = [
  {
    id: 1,
    title: 'Zadanie Jana 1',
    description: 'Opis 1',
    status: 'OPEN',
    priority: 'HIGH',
    category: 'Backend',
    assigneeId: 10,
    assigneeUsername: '  Jan_Kowalski  ',
    reporterUsername: 'admin',
    createdAt: '2026-12-20T10:00:00',
    updatedAt: '2026-12-20T10:00:00',
  },
  {
    id: 2,
    title: 'Zadanie Jana 2',
    description: 'Opis 2',
    status: 'RESOLVED',
    priority: 'MEDIUM',
    category: 'Frontend',
    assigneeId: 10,
    assigneeUsername: 'jan_kowalski',
    reporterUsername: 'pm',
    createdAt: '2026-12-20T11:00:00',
    updatedAt: '2026-12-20T11:00:00',
  },
  {
    id: 3,
    title: 'Zadanie Anny',
    description: 'Nie powinno pojawić się u Jana',
    status: 'IN_PROGRESS',
    priority: 'LOW',
    category: 'QA',
    assigneeId: 20,
    assigneeUsername: 'anna_nowak',
    reporterUsername: 'admin',
    createdAt: '2026-12-20T12:00:00',
    updatedAt: '2026-12-20T12:00:00',
  },
];

function getCounterCard(statusLabel: string): HTMLElement { 
  const label = screen
    .getAllByText(statusLabel)
    .find((el) => el.tagName === 'P' && el.className.includes('text-slate-500'));
  if (!label?.parentElement) {
    throw new Error(`Nie znaleziono kafelka licznika dla statusu ${statusLabel}`);
  }
  return label.parentElement;
}

describe('MyTasksPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'jan_kowalski', role: 'ROLE_EMPLOYEE' },
      isAuthenticated: true,
      saveAuthSession: vi.fn(),
      logout: vi.fn(),
    });
  });

  it('filtruje zadania po zalogowanym użytkowniku i przelicza liczniki statusów', async () => {
    vi.mocked(getAllTasks).mockResolvedValueOnce(sampleTasks);

    render(<MyTasksPage />);

    expect(screen.getByText('Ładowanie Twoich zadań...')).toBeInTheDocument();

    expect(await screen.findByText('Zadanie Jana 1')).toBeInTheDocument();
    expect(screen.getByText('Zadanie Jana 2')).toBeInTheDocument();
    expect(screen.queryByText('Zadanie Anny')).not.toBeInTheDocument();

    expect(getCounterCard('OPEN')).toHaveTextContent('1');
    expect(getCounterCard('IN_PROGRESS')).toHaveTextContent('0');
    expect(getCounterCard('RESOLVED')).toHaveTextContent('1');
    expect(getCounterCard('CLOSED')).toHaveTextContent('0');
  });

  it('preferuje prop currentUsername nad użytkownikiem z AuthContext', async () => {
    vi.mocked(getAllTasks).mockResolvedValueOnce(sampleTasks);

    render(<MyTasksPage currentUsername="anna_nowak" />);

    expect(await screen.findByText('Zadanie Anny')).toBeInTheDocument();
    expect(screen.queryByText('Zadanie Jana 1')).not.toBeInTheDocument();
  });

  it('wyświetla komunikat, gdy nie udało się ustalić zalogowanego użytkownika', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      saveAuthSession: vi.fn(),
      logout: vi.fn(),
    });
    vi.mocked(getAllTasks).mockResolvedValueOnce(sampleTasks);

    render(<MyTasksPage />);

    expect(
      await screen.findByText('Nie udało się ustalić zalogowanego użytkownika. Zaloguj się ponownie.')
    ).toBeInTheDocument();
  });

  it('wyświetla informację o braku przypisanych zadań, gdy lista po filtrze jest pusta', async () => {
    vi.mocked(getAllTasks).mockResolvedValueOnce([sampleTasks[2]]);

    render(<MyTasksPage />);

    expect(await screen.findByText(/Brak zadań przypisanych do użytkownika/i)).toBeInTheDocument();
  });

  it('wyświetla alert, gdy getAllTasks zakończy się błędem', async () => {
    vi.mocked(getAllTasks).mockRejectedValueOnce(new Error('Network error'));

    render(<MyTasksPage />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się pobrać Twoich zadań.');
  });

  it('zmienia status zadania przez updateTaskStatus i aktualizuje stan widoku', async () => {
    vi.mocked(getAllTasks).mockResolvedValueOnce([sampleTasks[0]]);
    const updatedTask: TaskResponse = { ...sampleTasks[0], status: 'RESOLVED' };
    vi.mocked(updateTaskStatus).mockResolvedValueOnce(updatedTask);

    render(<MyTasksPage />);

    await screen.findByText('Zadanie Jana 1');

    const select = screen.getByLabelText('Zmień status zadania #1');
    fireEvent.change(select, { target: { value: 'RESOLVED' } });

    await waitFor(() => {
      expect(updateTaskStatus).toHaveBeenCalledWith(1, 'RESOLVED');
      expect(select).toHaveValue('RESOLVED'); 
    });

    expect(getCounterCard('RESOLVED')).toHaveTextContent('1');
    expect(getCounterCard('OPEN')).toHaveTextContent('0');
  });

  it('ponownie pobiera zadania po kliknięciu Odśwież i obsługuje błąd zmiany statusu', async () => {
    vi.mocked(getAllTasks)
      .mockResolvedValueOnce([sampleTasks[0]])
      .mockResolvedValueOnce([sampleTasks[0], sampleTasks[1]]);
    vi.mocked(updateTaskStatus).mockRejectedValueOnce(new Error('Forbidden'));

    render(<MyTasksPage />);

    await screen.findByText('Zadanie Jana 1');

    fireEvent.click(screen.getByRole('button', { name: 'Odśwież' }));
    expect(await screen.findByText('Zadanie Jana 2')).toBeInTheDocument();
    expect(getAllTasks).toHaveBeenCalledTimes(2);

    const select = screen.getByLabelText('Zmień status zadania #1');
    fireEvent.change(select, { target: { value: 'CLOSED' } });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się zmienić statusu zadania #1.');
  });
});