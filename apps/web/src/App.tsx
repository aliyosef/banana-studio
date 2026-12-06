import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { LogoMark } from '@/components/ui/Logo';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/features/auth/LoginPage';
import { OverviewPage } from '@/features/overview/OverviewPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { ProjectLayout } from '@/features/projects/ProjectLayout';
import { ProjectOverview } from '@/features/projects/ProjectOverview';
import { ProjectIdentity } from '@/features/projects/ProjectIdentity';
import { ProjectClient } from '@/features/projects/ProjectClient';
import { TasksPage } from '@/features/tasks/TasksPage';
import { NotesPage } from '@/features/notes/NotesPage';

// Code-split the heaviest / less-frequently hit routes. The canvas pages pull
// in React Flow (the largest dependency), so they ship as their own chunks.
const named = <T extends string>(p: Promise<Record<T, React.ComponentType>>, key: T) =>
  p.then((m) => ({ default: m[key] }));

const InstallerPage = lazy(() => named(import('@/features/installer/InstallerPage'), 'InstallerPage'));
const ProjectFormPage = lazy(() => named(import('@/features/projects/ProjectFormPage'), 'ProjectFormPage'));
const StudioPage = lazy(() => named(import('@/features/studio/StudioPage'), 'StudioPage'));
const CanvasPage = lazy(() => named(import('@/features/canvas/CanvasPage'), 'CanvasPage'));
const CanvasListPage = lazy(() => named(import('@/features/canvas/CanvasListPage'), 'CanvasListPage'));
const GalleryPage = lazy(() => named(import('@/features/gallery/GalleryPage'), 'GalleryPage'));
const ProjectGallery = lazy(() => named(import('@/features/gallery/ProjectGallery'), 'ProjectGallery'));
const PlanPage = lazy(() => named(import('@/features/plan/PlanPage'), 'PlanPage'));
const McpPage = lazy(() => named(import('@/features/mcp/McpPage'), 'McpPage'));
const SettingsPage = lazy(() => named(import('@/features/settings/SettingsPage'), 'SettingsPage'));
const SharePage = lazy(() => named(import('@/features/gallery/SharePage'), 'SharePage'));

function Splash() {
  return (
    <div className="grid h-dvh place-items-center bg-bg">
      <div className="flex flex-col items-center gap-4 text-muted">
        <LogoMark size={36} />
        <Loader2 className="size-5 animate-spin" />
      </div>
    </div>
  );
}

export function App() {
  const status = useAuth((s) => s.status);
  const init = useAuth((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  // Public share links must render without waiting on (or requiring) auth.
  const isPublicShare = window.location.pathname.startsWith('/s/');

  if (status === 'loading' && !isPublicShare) return <Splash />;
  const authed = status === 'authed';

  return (
    <Suspense fallback={<Splash />}>
    <Routes>
      {/* Public, no-auth image share page */}
      <Route path="/s/:token" element={<SharePage />} />
      <Route path="/login" element={authed ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/installer" element={<InstallerPage />} />
      <Route
        path="/projects/:id/canvas/:canvasId"
        element={authed ? <CanvasPage /> : <Navigate to="/login" replace />}
      />

      <Route element={authed ? <AppShell /> : <Navigate to="/login" replace />}>
        <Route index element={<OverviewPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/new" element={<ProjectFormPage />} />

        <Route path="projects/:id" element={<ProjectLayout />}>
          <Route index element={<ProjectOverview />} />
          <Route path="generate" element={<StudioPage />} />
          <Route path="canvas" element={<CanvasListPage />} />
          <Route path="gallery" element={<ProjectGallery />} />
          <Route path="plan" element={<PlanPage />} />
          <Route path="identity" element={<ProjectIdentity />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="notes" element={<NotesPage />} />
          <Route path="client" element={<ProjectClient />} />
          <Route path="edit" element={<ProjectFormPage />} />
        </Route>

        <Route path="gallery" element={<GalleryPage />} />
        <Route path="mcp" element={<McpPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
