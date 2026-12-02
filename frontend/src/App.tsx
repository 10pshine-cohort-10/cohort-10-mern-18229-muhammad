import { lazy, Suspense } from 'react';
import type { ReactElement } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards';
import { Spinner } from './components/Spinner';
import { AuthProvider } from './context/AuthContext';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { SignupPage } from './pages/SignupPage';

// The rich text editor is the heaviest dependency, so load it only when needed.
const NoteEditorPage = lazy(async () => {
  const mod = await import('./pages/NoteEditorPage');
  return { default: mod.NoteEditorPage };
});

function EditorRoute(): ReactElement {
  return (
    <Suspense fallback={<Spinner label="Loading editor…" />}>
      <NoteEditorPage />
    </Suspense>
  );
}

export function AppRoutes(): ReactElement {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/notes/new" element={<EditorRoute />} />
          <Route path="/notes/:id" element={<EditorRoute />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function App(): ReactElement {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
