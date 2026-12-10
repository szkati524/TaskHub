import { NavLink } from "react-router-dom";
import type { NavItem } from "../types/navigation";

const NAV_ITEMS: NavItem[] = [
    {key: 'tasks', label: 'Zadania', to: '/tasks'},
    {key: 'my-tasks', label: 'Twoje zadania', to: '/my-tasks'},
    {key: 'profile', label: 'Twój profil', to: '/profile'},
];
export function Navbar() {
    return(
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                <NavLink 
                to="/"
                className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900"
                >
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-semibold text-white">

                    </span>
                    <span>TaskHub</span>
                </NavLink>
                <nav aria-label="Nawigacja główna" className="flex items-center gap-1 sm:gap-2">
                    {NAV_ITEMS.map((item) => (
                        <NavLink
                        key={item.key}
                        to={item.to}
                        className={({ isActive}) => 
                        [
                            'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                            isActive
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                        ].join(' ')
                  
                }
                >
                    {item.label}
                    </NavLink>
                    ))}
                </nav>
            </div>
        </header>
    );
}