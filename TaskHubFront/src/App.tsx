import { Navigate,Route,Routes } from "react-router-dom";
import { MainLayout } from "./layouts/MainLayout";
import { HomePage } from "./pages/HomePage";

function PlaceholderPage({title}: {title:string}) {
  return(
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">
        Ten widok dodamy w kolejnym kroku.
      </p>
    </div>
  );
}
export function App(){
  return(
    <Routes>
      <Route element={<MainLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/tasks" element={<PlaceholderPage title="Zadania" />} />
      <Route path="/my-tasks" element={<PlaceholderPage title="Twoje zadania" />} />
      <Route path="/profile" element={<PlaceholderPage title="Twój profil" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
      
      </Route>
    </Routes>
  );
}
export default App;