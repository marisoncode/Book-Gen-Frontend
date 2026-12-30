import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { CreateBookPage } from "./pages/CreateBookPage";
import { SettingsPage } from "./pages/SettingsPage";
import { BookWorkflowPage } from "./pages/BookWorkflowPage";
import { ThemesPage } from "./pages/ThemesPage";
import { FontsPage } from "./pages/FontsPage";
import { AssetsPage } from "./pages/AssetsPage";

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="create" element={<CreateBookPage />} />
          <Route path="books/:bookId/workflow" element={<BookWorkflowPage />} />
          <Route path="assets" element={<AssetsPage />} />
          <Route path="templates" element={<ThemesPage />} />
          <Route path="fonts" element={<FontsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
