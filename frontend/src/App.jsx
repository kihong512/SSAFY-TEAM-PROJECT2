import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import { AuthProvider } from './auth/AuthContext';
import {
  MfaEnrollmentRoute,
  MfaPendingRoute,
  ProtectedRoute,
  PublicOnlyRoute,
  RootRedirect,
} from './auth/AuthRoutes';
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
import AutoTransferPage from './pages/AutoTransferPage';
import AutoTransferSetupPage from './pages/AutoTransferSetupPage';
import TransferPage from './pages/TransferPage';
import SplitExpensePage from './pages/SplitExpensePage';
import MfaVerifyPage from './pages/MfaVerifyPage';
import PushNotificationPage from './pages/PushNotificationPage';
import MfaIntroPage from './pages/MfaIntroPage';
import MfaSetupPage from './pages/MfaSetupPage';
import JoinGroupPage from './pages/JoinGroupPage';
import { shouldAllowGuardedInteraction } from './lib/interactionGuards';
import './styles/integration.css';

function App() {
  useEffect(() => {
    const preventGuardedInteraction = (event) => {
      if (shouldAllowGuardedInteraction(event.target)) {
        return;
      }

      event.preventDefault();
    };

    document.addEventListener('selectstart', preventGuardedInteraction);
    document.addEventListener('dragstart', preventGuardedInteraction);

    return () => {
      document.removeEventListener('selectstart', preventGuardedInteraction);
      document.removeEventListener('dragstart', preventGuardedInteraction);
    };
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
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

          <Route element={<MfaEnrollmentRoute />}>
            <Route path="/mfa/intro" element={<MfaIntroPage />} />
            <Route path="/mfa/setup" element={<MfaSetupPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="timeline/map" element={<TimelineMapPage />} />
            <Route path="join/:inviteCode" element={<JoinGroupPage />} />
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/groups" replace />} />
              <Route path="groups" element={<MainPage />} />
              <Route path="groups/:id/edit" element={<CreateGroupPage />} />
              <Route path="create" element={<CreateGroupPage />} />
              <Route path="groups/:id/expenses" element={<ExpenseHistoryPage />} />
              <Route path="groups/:id/split" element={<SplitExpensePage />} />
              <Route path="groups/:id" element={<GroupDetailPage />} />
              <Route path="groups/none/expenses" element={<ExpenseHistoryPage />} />
              <Route path="groups/none/split" element={<SplitExpensePage />} />
              <Route path="groups/none" element={<GroupDetailPage />} />
              <Route path="split" element={<Navigate to="/groups/1/split" replace />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="profile/security" element={<ProfileSecurityPage />} />
              <Route path="profile/transfer" element={<TransferPage />} />
              <Route path="profile/auto-transfer" element={<AutoTransferPage />} />
              <Route path="profile/auto-transfer/setup" element={<AutoTransferSetupPage />} />
              <Route path="profile/history" element={<TransferHistoryPage />} />
              <Route path="profile/push-history" element={<PushNotificationPage />} />
              <Route path="timeline" element={<TimelinePage />} />
              <Route path="billing" element={<BillingStatusPage />} />
            </Route>
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
