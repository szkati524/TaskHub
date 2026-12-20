import { beforeEach, describe, expect, it, vi } from 'vitest'; 
import { fireEvent, render, screen } from '@testing-library/react'; 
import { TaskCard } from './TaskCard'; 
import type { TaskResponse } from '../types/model'; 

const baseTask: TaskResponse = { 
  id: 12, 
  title: 'Naprawić błąd logowania', 
  description: 'Token po wygaśnięciu nie przekierowuje na /login', 
  status: 'OPEN', 
  priority: 'HIGH', 
  category: 'Auth', 
  assigneeId: 3, 
  assigneeUsername: 'jan_kowalski', 
  reporterUsername: 'anna_nowak', 
  createdAt: '2026-12-20T10:00:00', 
  updatedAt: '2026-12-20T10:00:00', 
};

describe('TaskCard', () => { 
  const onStatusChange = vi.fn(); 
  const onSelectTask = vi.fn();

  beforeEach(() => { 
    vi.clearAllMocks(); 
  });

  it('renderuje podstawowe dane zadania, odznaki i przypisania', () => { 
    render( 
      <TaskCard
        task={baseTask}
        onStatusChange={onStatusChange}
        onSelectTask={onSelectTask}
      />
    );

    expect(screen.getByRole('heading', { name: 'Naprawić błąd logowania' })).toBeInTheDocument(); 
    expect(screen.getByText('#12')).toBeInTheDocument(); 
    expect(screen.getByText('Auth')).toBeInTheDocument(); 
    expect(screen.getByText('Token po wygaśnięciu nie przekierowuje na /login')).toBeInTheDocument(); 
    expect(screen.getByText('jan_kowalski')).toBeInTheDocument();
    expect(screen.getByText('anna_nowak')).toBeInTheDocument(); 
    expect(screen.getByRole('button', { name: 'Szczegóły i komentarze' })).toBeInTheDocument(); 
  });

  it('renderuje teksty zastępcze dla braku opisu, kategorii oraz przypisań', () => { 
    const minimalTask: TaskResponse = { 
      ...baseTask,
      id: 99,
      description: '',
      category: '',
      assigneeUsername: null,
      reporterUsername: null,
    };

    render(<TaskCard task={minimalTask} onStatusChange={onStatusChange} />); 

    expect(screen.getByText('Brak opisu zadania.')).toBeInTheDocument(); 
    expect(screen.getByText('Nieprzypisane')).toBeInTheDocument(); 
    expect(screen.getByText('Brak')).toBeInTheDocument(); 
    expect(screen.queryByText('Auth')).not.toBeInTheDocument(); 
    expect(screen.queryByRole('button', { name: 'Szczegóły i komentarze' })).not.toBeInTheDocument(); 
  });

  it('wywołuje onStatusChange po zmianie wartości w liście rozwijanej statusu', () => { 
    render(<TaskCard task={baseTask} onStatusChange={onStatusChange} />); 

    const select = screen.getByLabelText('Zmień status zadania #12'); 
    expect(select).toHaveValue('OPEN'); 

    fireEvent.change(select, { target: { value: 'RESOLVED' } });

    expect(onStatusChange).toHaveBeenCalledTimes(1); 
    expect(onStatusChange).toHaveBeenCalledWith(12, 'RESOLVED'); 
  });

  it('wywołuje onSelectTask po kliknięciu przycisku Szczegóły i komentarze', () => { 
    render( 
      <TaskCard
        task={baseTask}
        onStatusChange={onStatusChange}
        onSelectTask={onSelectTask}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Szczegóły i komentarze' })); 

    expect(onSelectTask).toHaveBeenCalledTimes(1); 
    expect(onSelectTask).toHaveBeenCalledWith(baseTask); 
  });

  it('nakłada klasy zaznaczenia i właściwe kolory odznak dla priorytetu oraz statusu', () => { 
    const criticalResolvedTask: TaskResponse = { 
      ...baseTask,
      priority: 'CRITICAL',
      status: 'RESOLVED',
    };

    const { container } = render( 
      <TaskCard
        task={criticalResolvedTask}
        onStatusChange={onStatusChange}
        isSelected={true}
      />
    );

    const article = container.querySelector('article'); 
    expect(article).toHaveClass('border-indigo-500', 'ring-2'); 

    const badges = screen.getAllByText('RESOLVED'); 
    const statusBadge = badges.find((el) => el.tagName === 'SPAN'); 
    expect(statusBadge).toHaveClass('bg-emerald-50', 'text-emerald-700'); 

    const priorityBadge = screen.getByText('CRITICAL'); 
    expect(priorityBadge).toHaveClass('bg-rose-100', 'text-rose-800'); 
  });
});