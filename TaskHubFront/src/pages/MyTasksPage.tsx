import { useEffect, useMemo, useState } from 'react'; 
import { getAllTasks, updateTaskStatus } from '../api/tasksApi'; 
import { TaskCard } from '../components/TaskCard'; 
import type { TaskResponse, TaskStatus } from '../types/model'; 

interface MyTasksPageProps { 
  currentUsername?: string; 
} 

export function MyTasksPage({ currentUsername = '' }: MyTasksPageProps) { 
  const [allTasks, setAllTasks] = useState<TaskResponse[]>([]); 
  const [usernameFilter, setUsernameFilter] = useState<string>(currentUsername); 
  const [isLoading, setIsLoading] = useState<boolean>(true); 
  const [errorMessage, setErrorMessage] = useState<string | null>(null); 

  useEffect(() => { 
    if (currentUsername) { 
      setUsernameFilter(currentUsername); 
    } 
  }, [currentUsername]); 

  async function loadTasks() { 
    setIsLoading(true); 
    setErrorMessage(null); 

    try { 
      const data = await getAllTasks(); 
      setAllTasks(data); 
    } catch { 
      setErrorMessage('Nie udało się pobrać Twoich zadań. Sprawdź połączenie z backendem i token JWT.');
    } finally { 
      setIsLoading(false); 
    } 
  } 

  useEffect(() => { 
    void loadTasks(); 
  }, []); 

  const myTasks = useMemo(() => { 
    const normalizedFilter = usernameFilter.trim().toLowerCase(); 
    if (!normalizedFilter) { 
      return []; 
    } 
    return allTasks.filter( 
      (task) => task.assigneeUsername?.trim().toLowerCase() === normalizedFilter 
    ); 
  }, [allTasks, usernameFilter]); 

  const statusCounts = useMemo(() => { 
    const counts: Record<TaskStatus, number> = { 
      OPEN: 0, 
      IN_PROGRESS: 0, 
      RESOLVED: 0, 
      CLOSED: 0, 
    }; 

    for (const task of myTasks) { 
      counts[task.status] = (counts[task.status] ?? 0) + 1; 
    } 

    return counts; 
  }, [myTasks]); 

  async function handleStatusChange(taskId: number, nextStatus: TaskStatus) { 
    setErrorMessage(null); 

    try { 
      const updated = await updateTaskStatus(taskId, nextStatus); 
      setAllTasks((prev) =>
        prev.map((item) => (item.id === taskId ? updated : item)) 
      ); 
    } catch { 
      setErrorMessage(`Nie udało się zmienić statusu zadania #${taskId}.`); 
    } 
  } 

  return ( 
    <section className="space-y-6"> 
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:flex-row md:items-center"> 
        <div> {/* Lewa strona nagłówka */}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Twoje zadania</h1> 
          <p className="mt-1 text-sm text-slate-600"> 
            Zadania przypisane do wybranego użytkownika (`assigneeUsername`) wraz z szybkim podglądem statusów.
          </p>
        </div>

        <div className="w-full md:w-72"> 
          <label htmlFor="my-tasks-username" className="block text-xs font-semibold text-slate-600"> 
            Nazwa użytkownika (`assigneeUsername`) 
          </label>
          <input 
            id="my-tasks-username" 
            type="text" 
            value={usernameFilter} 
            onChange={(e) => setUsernameFilter(e.target.value)} 
            placeholder="np. jan_kowalski" 
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none" 
          />
        </div>
      </div>

    
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"> 
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"> 
          <p className="text-xs font-semibold text-slate-500">OPEN</p> 
          <p className="mt-1 text-2xl font-bold text-indigo-600">{statusCounts.OPEN}</p> 
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"> 
          <p className="text-xs font-semibold text-slate-500">IN_PROGRESS</p> 
          <p className="mt-1 text-2xl font-bold text-amber-600">{statusCounts.IN_PROGRESS}</p> 
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"> 
          <p className="text-xs font-semibold text-slate-500">RESOLVED</p> 
          <p className="mt-1 text-2xl font-bold text-emerald-600">{statusCounts.RESOLVED}</p> 
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"> 
          <p className="text-xs font-semibold text-slate-500">CLOSED</p> 
          <p className="mt-1 text-2xl font-bold text-slate-700">{statusCounts.CLOSED}</p> 
        </div>
      </div>

      {errorMessage && ( 
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"> 
          {errorMessage} 
        </div>
      )}

      {isLoading ? ( 
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"> 
          Ładowanie Twoich zadań... 
        </div>
      ) : !usernameFilter.trim() ? ( 
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600"> 
          Wpisz powyżej nazwę użytkownika (`username`), aby zobaczyć zadania przypisane do tego konta. 
        </div>
      ) : myTasks.length === 0 ? ( 
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"> 
          Brak zadań przypisanych do użytkownika <strong>{usernameFilter.trim()}</strong>. 
        </div>
      ) : ( 
        <div className="grid gap-4 md:grid-cols-2"> 
          {myTasks.map((task) => ( 
            <TaskCard 
              key={task.id} 
              task={task} 
              onStatusChange={handleStatusChange} 
            />
          ))}
        </div>
      )}
    </section>
  ); 
} 