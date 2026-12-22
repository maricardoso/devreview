import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/auth/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { RulesPage } from "@/pages/RulesPage";
import { HistoryPage } from "@/pages/HistoryPage";
import { AdrsPage } from "@/pages/AdrsPage";
import { AdminPage } from "@/pages/AdminPage";
import { UserSettingsPage } from "@/pages/UserSettingsPage";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/regras" element={<RulesPage />} />
            <Route path="/historico" element={<HistoryPage />} />
            <Route path="/adrs" element={<AdrsPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/configuracoes" element={<UserSettingsPage />} />
          </Routes>
        </AppLayout>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
