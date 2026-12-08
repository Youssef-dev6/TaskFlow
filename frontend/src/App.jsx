import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import AuthForm from "./pages/AuthForm";
import AppLayout from "./components/layout/AppLayout";
import TodoList from "./components/todos/TodoList";
import TrashPage from "./pages/TrashPage";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminDashboard from "./pages/admin/AdminDashboard";
import Profile from "./pages/Profile";
import AdminProjectsPage from "./pages/admin/AdminProjectsPage";
import ProjectDetails from "./pages/admin/ProjectDetails";
import AssignedProjects from "./components/todos/AssignedProjects";
import NotificationSettings from "./pages/NotificationSettings";
import AdminActivity from "./pages/admin/AdminActivity";


function AdminOnly({ children }) {
  const { user } = useAuth();

  if (user?.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
}

function HomeRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return <TodoList />;
}

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        Loading...
      </div>
    );
  }

  return (
    <Routes>
      {/* Authentication */}
      <Route
        path="/login"
        element={
          user ? <Navigate to="/" replace /> : <AuthForm mode="login" />
        }
      />

      <Route
        path="/register"
        element={
          user ? <Navigate to="/" replace /> : <AuthForm mode="register" />
        }
      />

      {/* Application Layout */}
      <Route element={<AppLayout />}>
        {/* Home */}
        <Route path="/" element={<HomeRedirect />} />

        {/* User Trash */}
        <Route
          path="/trash"
          element={
            user?.role === "admin" ? (
              <Navigate to="/admin" replace />
            ) : (
              <TrashPage />
            )
          }
        />

        {/* Admin Dashboard */}
        <Route
  path="/admin"
  element={
    <AdminOnly>
      <AdminDashboard />
    </AdminOnly>
  }
/>

{/* Admin Activity */}
<Route
  path="/admin/activity"
  element={
    <AdminOnly>
      <AdminActivity />
    </AdminOnly>
  }
/>

        {/* Admin Users */}
        <Route
          path="/admin/users"
          element={
            <AdminOnly>
              <AdminUsers />
            </AdminOnly>
          }
        />
        {/* Admin Projects */}
<Route
  path="/admin/projects"
  element={
    <AdminOnly>
      <AdminProjectsPage />
    </AdminOnly>
  }
/>
{/* User Projects */}
<Route
  path="/projects"
  element={
    !user ? (
      <Navigate to="/login" replace />
    ) : user.role === "admin" ? (
      <Navigate to="/admin/projects" replace />
    ) : (
      <AssignedProjects />
    )
  }
/>

{/* Notification Settings */}
<Route
  path="/settings/notifications"
  element={
    !user ? (
      <Navigate to="/login" replace />
    ) : (
      <NotificationSettings />
    )
  }
/>

<Route
  path="/admin/projects/:id"
  element={
    <AdminOnly>
      <ProjectDetails />
    </AdminOnly>
  }
/>

        {/* Profile */}
        <Route path="/profile" element={<Profile />} />
      </Route>

      {/* Unknown Routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
