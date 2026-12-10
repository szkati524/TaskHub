import { Link } from "react-router-dom";
import type { UserGreetingInfo } from "../types/navigation";

interface HomePageProps {
    user?: UserGreetingInfo;
}
function formatDisplayName(user?: UserGreetingInfo): string{
    const fullName = [user?.firstName, user?.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');

    if(fullName) {
        return fullName;
    }
    if(user?.username?.trim()){
        return user.username.trim();
    }
    return 'Użytkowniku';
}
export function HomePage({user}: HomePageProps){
    const displayName = formatDisplayName(user);
    return (
        <section className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <p className="text-sm font-medium text-indigo-600">TaskHub</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Witaj, {displayName}
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
                    Wybierz sekcję w górnym pasku nawigacyjnym,aby przejść do listy zadań,swoich zadań lub profilu.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                    to="/tasks"
                    className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                    >
                        Zadania
                    </Link>
                    <Link
                    to="/my-tasks"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                        Twoje zadania
                    </Link>
                    <Link 
                    to="/profile"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                        Twój profil
                    </Link>
                </div>
            </div>
        </section>
    );
}
