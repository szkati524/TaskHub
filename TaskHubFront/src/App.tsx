import { Navigate,Route,Routes } from "react-router-dom";
import { MainLayout } from "./layouts/MainLayout";
import { HomePage } from "./pages/HomePage";
import { TasksPage } from "./pages/TasksPage";
import { MyTasksPage } from "./pages/MyTasksPage";
import { AuthProvider,useAuth } from "./context/AuthContext";
import { ProfilePage } from "./pages/ProfilePage";
import { LoginPage } from "./pages/LoginPage";
import { ProtectedRoute } from "./components/ProtectedRoute";

function AppRoutes() { 
  const { user, isAuthenticated } = useAuth(); 

  return ( 
    <Routes> 
      <Route element={<MainLayout />}> 
        <Route 
          path="/"
          element={
            <ProtectedRoute> 
              <HomePage user={user ?? undefined} /> 
            </ProtectedRoute>
          }
        />
        <Route 
          path="/tasks"
          element={
            <ProtectedRoute> 
              <TasksPage currentUsername={user?.username} currentRole={user?.role} /> 
            </ProtectedRoute>
          }
        />
        <Route 
          path="/my-tasks"
          element={
            <ProtectedRoute> 
              <MyTasksPage currentUsername={user?.username} /> 
            </ProtectedRoute>
          }
        />
        <Route 
          path="/profile"
          element={
            <ProtectedRoute> 
              <ProfilePage /> 
            </ProtectedRoute>
          }
        />
        <Route 
          path="/login"
          element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
        />
        <Route path="*" element={<Navigate to="/" replace />} /> 
      </Route>
    </Routes>
  ); 
} 

export function App() { 
  return (
    <AuthProvider> 
      <AppRoutes /> 
    </AuthProvider>
  ); 
} 

export default App; 