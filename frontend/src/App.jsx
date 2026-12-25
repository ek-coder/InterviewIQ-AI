import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { KnowledgeBasePage } from "./pages/KnowledgeBasePage";
import { CreateInterviewPage } from "./pages/CreateInterviewPage";
import { InterviewHistoryPage } from "./pages/InterviewHistoryPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { StudyPlannerPage } from "./pages/StudyPlannerPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="knowledge-base" element={<KnowledgeBasePage />} />
          <Route path="create-interview" element={<CreateInterviewPage />} />
          <Route path="history" element={<InterviewHistoryPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="study-planner" element={<StudyPlannerPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
