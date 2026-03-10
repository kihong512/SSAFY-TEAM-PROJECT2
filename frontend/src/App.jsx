import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import { AuthProvider } from './auth/AuthContext';
import { MfaPendingRoute, ProtectedRoute, PublicOnlyRoute, RootRedirect } from './auth/AuthRoutes';
import AuthCallbackPage from './pages/AuthCallbackPage';
import OnboardingPage from './pages/OnboardingPage';
import LoginPage from './pages/LoginPage';
import MainPage from './pages/MainPage';
import CreateGroupPage from './pages/CreateGroupPage';
import GroupDetailPage from './pages/GroupDetailPage';
import ProfilePage from './pages/ProfilePage';
import ProfileSecurityPage from './pages/ProfileSecurityPage';
import TimelinePage from './pages/TimelinePage';
import TimelineMapPage from './pages/TimelineMapPage';
import ExpenseHistoryPage from './pages/ExpenseHistoryPage';
import TransferHistoryPage from './pages/TransferHistoryPage';
import BillingStatusPage from './pages/BillingStatusPage';
import { TimelineDataProvider } from './timeline/TimelineDataContext';
import AutoTransferPage from './pages/AutoTransferPage';

import MfaVerifyPage from './pages/MfaVerifyPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TimelineDataProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />

            <Route element={<PublicOnlyRoute />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
            </Route>

            <Route element={<MfaPendingRoute />}>
              <Route path="/mfa/verify" element={<MfaVerifyPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Layout />}>
                <Route index element={<Navigate to="/groups" replace />} />
                <Route path="groups" element={<MainPage />} />
                <Route path="create" element={<CreateGroupPage />} />
                <Route path="groups/:id/expenses" element={<ExpenseHistoryPage />} />
                <Route path="groups/:id" element={<GroupDetailPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="profile/security" element={<ProfileSecurityPage />} />
                <Route path="profile/auto-transfer" element={<AutoTransferPage />} />
                <Route path="profile/history" element={<TransferHistoryPage />} />
                <Route path="timeline" element={<TimelinePage />} />
                <Route path="billing" element={<BillingStatusPage />} />
              </Route>
            </Route>

            <Route element={<MfaPendingRoute />}>
              <Route path="/mfa/verify" element={<MfaVerifyPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="timeline/map" element={<TimelineMapPage />} />
              <Route path="/" element={<Layout />}>
                <Route index element={<Navigate to="/groups" replace />} />
                <Route path="groups" element={<MainPage />} />
                <Route path="create" element={<CreateGroupPage />} />
                <Route path="groups/:id/expenses" element={<ExpenseHistoryPage />} />
                <Route path="groups/:id" element={<GroupDetailPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="profile/security" element={<ProfileSecurityPage />} />
                <Route path="profile/history" element={<TransferHistoryPage />} />
                <Route path="timeline" element={<TimelinePage />} />
                <Route path="billing" element={<BillingStatusPage />} />
              </Route>
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </TimelineDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
