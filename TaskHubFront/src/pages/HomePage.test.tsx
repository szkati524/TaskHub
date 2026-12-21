import { describe, expect, it } from 'vitest'; 
import { render, screen } from '@testing-library/react'; 
import { MemoryRouter } from 'react-router-dom'; 
import { HomePage } from './HomePage'; 
import type { UserGreetingInfo } from '../types/navigation'; 

function renderHomePage(user?: UserGreetingInfo) { 
  return render(
    <MemoryRouter> 
      <HomePage user={user} /> 
    </MemoryRouter>
  );
}

describe('HomePage', () => { 
  it('renderuje powitanie domyślne, gdy nie przekazano użytkownika', () => { 
    renderHomePage(); 

    expect(screen.getByRole('heading', { name: 'Witaj, Użytkowniku' })).toBeInTheDocument(); 
    expect(screen.getByText('TaskHub')).toBeInTheDocument(); 
  });

  it('przycina białe znaki z nazwy użytkownika i wyświetla spersonalizowane powitanie', () => { 
    renderHomePage({ username: '  jan_kowalski  ', role: 'ROLE_EMPLOYEE' }); 

    expect(screen.getByRole('heading', { name: 'Witaj, jan_kowalski' })).toBeInTheDocument(); 
  });

  it('wraca do Użytkowniku, gdy username składa się wyłącznie ze spacji', () => { 
    renderHomePage({ username: '   ', role: 'ROLE_PM' }); 

    expect(screen.getByRole('heading', { name: 'Witaj, Użytkowniku' })).toBeInTheDocument(); 
  });

  it('renderuje wszystkie linki szybkiego dostępu z poprawnymi ścieżkami', () => { 
    renderHomePage({ username: 'anna_nowak', role: 'ROLE_ADMIN' }); 

    expect(screen.getByRole('link', { name: 'Zadania' })).toHaveAttribute('href', '/tasks'); 
    expect(screen.getByRole('link', { name: 'Twoje zadania' })).toHaveAttribute('href', '/my-tasks'); 
    expect(screen.getByRole('link', { name: 'Twój profil' })).toHaveAttribute('href', '/profile'); 
  });

  it('renderuje kontener odznaki roli tylko wtedy, gdy user.role jest ustawione', () => { 
    const { container, rerender } = render( 
      <MemoryRouter>
        <HomePage user={{ username: 'jan_kowalski' }} />
      </MemoryRouter>
    );

    const roleBadgeSelector = 'span.rounded-full'; 
    expect(container.querySelector(roleBadgeSelector)).toBeNull(); 

    rerender( 
      <MemoryRouter>
        <HomePage user={{ username: 'jan_kowalski', role: 'ROLE_ADMIN' }} />
      </MemoryRouter>
    );

    expect(container.querySelector(roleBadgeSelector)).toBeInTheDocument(); 
  });
});