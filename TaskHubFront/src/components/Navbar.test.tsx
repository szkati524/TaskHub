import { describe, expect, it } from 'vitest'; 
import { render, screen } from '@testing-library/react'; 
import { MemoryRouter } from 'react-router-dom'; 
import { Navbar } from './Navbar'; 

function renderNavbar(initialPath = '/') { 
  return render( 
    <MemoryRouter initialEntries={[initialPath]}> 
      <Navbar /> 
    </MemoryRouter>
  );
}

describe('Navbar', () => { 
  it('renderuje markę TaskHub prowadzącą do strony głównej', () => { 
    renderNavbar('/'); 

    const brandLink = screen.getByRole('link', { name: /taskhub/i }); 
    expect(brandLink).toBeInTheDocument(); 
    expect(brandLink).toHaveAttribute('href', '/'); 
  });

  it('renderuje wszystkie linki nawigacji głównej z poprawnymi ścieżkami', () => { 
    renderNavbar('/'); 

    const nav = screen.getByRole('navigation', { name: 'Nawigacja główna' }); 
    expect(nav).toBeInTheDocument(); 

    expect(screen.getByRole('link', { name: 'Zadania' })).toHaveAttribute('href', '/tasks'); 
    expect(screen.getByRole('link', { name: 'Twoje zadania' })).toHaveAttribute('href', '/my-tasks'); 
    expect(screen.getByRole('link', { name: 'Twój profil' })).toHaveAttribute('href', '/profile'); 
  });

  it('oznacza aktywny link dla bieżącej ścieżki /tasks', () => { 
    renderNavbar('/tasks'); 

    const tasksLink = screen.getByRole('link', { name: 'Zadania' }); 
    const myTasksLink = screen.getByRole('link', { name: 'Twoje zadania' }); 
    const profileLink = screen.getByRole('link', { name: 'Twój profil' }); 

    expect(tasksLink).toHaveClass('bg-indigo-600', 'text-white'); 
    expect(myTasksLink).toHaveClass('text-slate-600'); 
    expect(myTasksLink).not.toHaveClass('bg-indigo-600'); 
    expect(profileLink).not.toHaveClass('bg-indigo-600'); 
  });

  it('nie podświetla pozycji menu, gdy jesteśmy na stronie głównej /', () => { 
    renderNavbar('/'); 

    expect(screen.getByRole('link', { name: 'Zadania' })).not.toHaveClass('bg-indigo-600'); 
    expect(screen.getByRole('link', { name: 'Twoje zadania' })).not.toHaveClass('bg-indigo-600'); 
    expect(screen.getByRole('link', { name: 'Twój profil' })).not.toHaveClass('bg-indigo-600'); 
  });
});