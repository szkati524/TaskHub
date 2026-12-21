import { describe, expect, it } from 'vitest'; 
import { render, screen } from '@testing-library/react'; 
import { MemoryRouter, Route, Routes } from 'react-router-dom'; 
import { MainLayout } from './MainLayout'; 

describe('MainLayout', () => { 
  it('renderuje Navbar oraz zawartość zagnieżdżonej trasy w Outlet', () => { 
    render(
      <MemoryRouter initialEntries={['/tasks']}> 
        <Routes>
          <Route element={<MainLayout />}> 
            <Route path="/tasks" element={<div>Widok listy zadań</div>} /> 
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('navigation', { name: 'Nawigacja główna' })).toBeInTheDocument(); 
    expect(screen.getByText('TaskHub')).toBeInTheDocument(); 
    expect(screen.getByText('Widok listy zadań')).toBeInTheDocument(); 

    const main = screen.getByRole('main'); 
    expect(main).toHaveClass('mx-auto', 'max-w-6xl'); 
  });
});