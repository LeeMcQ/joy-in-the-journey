import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ThemeSync } from "@/components/ui/ThemeSync";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { ToastContainer } from "@/components/ui/Toast";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { AppShell } from "@/components/layout/AppShell";
import { loadStudies } from "@/store/useAppStore";

// Pages that show studies wait for the study text; the Bible opens without it.
const HomePage = lazy(() => loadStudies().then(() => import("@/pages/HomePage")).then((m) => ({ default: m.HomePage })));
const StudyListPage = lazy(() => loadStudies().then(() => import("@/pages/StudyListPage")).then((m) => ({ default: m.StudyListPage })));
const StudyPage = lazy(() => loadStudies().then(() => import("@/pages/StudyPage")).then((m) => ({ default: m.StudyPage })));
const NotesPage = lazy(() => loadStudies().then(() => import("@/pages/NotesPage")).then((m) => ({ default: m.NotesPage })));
const BiblePage = lazy(() => import("@/pages/BiblePage").then((m) => ({ default: m.BiblePage })));
const MorePage = lazy(() => import("@/pages/MorePage").then((m) => ({ default: m.MorePage })));

export default function App() {
  const location = useLocation();
  return (
    <ErrorBoundary>
      <ThemeSync />
      <AppShell>
        <Suspense fallback={<PageSkeleton />}>
          <Routes location={location} key={location.pathname}>
            <Route path="/home" element={<HomePage />} />
            <Route path="/studies" element={<StudyListPage />} />
            <Route path="/study/:id" element={<StudyPage />} />
            <Route path="/bible" element={<BiblePage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/more" element={<MorePage />} />
            <Route path="*" element={<Navigate to="/bible" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
      <ToastContainer />
    </ErrorBoundary>
  );
}
