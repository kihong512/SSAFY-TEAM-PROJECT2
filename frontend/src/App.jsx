import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';

import OnboardingPage from './pages/OnboardingPage';
import LoginPage from './pages/LoginPage';
import MainPage from './pages/MainPage';
import CreateGroupPage from './pages/CreateGroupPage';
import GroupDetailPage from './pages/GroupDetailPage';
import ProfilePage from './pages/ProfilePage';
import TimelinePage from './pages/TimelinePage';
import ExpenseHistoryPage from './pages/ExpenseHistoryPage';
import TransferHistoryPage from './pages/TransferHistoryPage';


function App() {

  return (
    <BrowserRouter>
      <Routes>
        {/* Auth routes without standard layout */}
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Routes within standard app layout */}
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/groups" replace />} />
          <Route path="groups" element={<MainPage />} />
          <Route path="create" element={<CreateGroupPage />} />
          <Route path="groups/:id/expenses" element={<ExpenseHistoryPage />} />
          <Route path="groups/:id" element={<GroupDetailPage />} />

          <Route path="profile" element={<ProfilePage />} />
          <Route path="profile/history" element={<TransferHistoryPage />} />
          <Route path="timeline" element={<TimelinePage />} />

        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
