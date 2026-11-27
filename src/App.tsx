import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ChatPage } from './pages/ChatPage';
import { CodeEditorPage } from './pages/CodeEditorPage';
import { ExplorePage } from './pages/ExplorePage';
import { HistoryPage } from './pages/HistoryPage';
import { ImageStudioPage } from './pages/ImageStudioPage';
import { LoginPage } from './pages/LoginPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { Scene3DPage } from './pages/Scene3DPage';
import {
  AccountPage,
  BillingPage,
  SettingsPage,
} from './pages/SettingsAccountBillingPages';
import { SharedPage } from './pages/SharedPage';
import { VaultPage } from './pages/VaultPage';
import { VoiceLivePage } from './pages/VoiceLivePage';

const ActiveRouteView: React.FC = () => {
  const { authReady, firebaseUser, route } = useWorkspace();

  if (!authReady) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F3F4F6] flex flex-col items-center justify-center gap-3">
        <img
          src="/nexcode-emblem.png"
          alt="NexCode Studio"
          className="w-12 h-12 rounded-xl object-cover border border-cyan-500/30"
        />
        <div className="text-xs font-mono text-cyan-400">Menyiapkan NexCode Studio...</div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (route) {
      case 'chat':
        return <ChatPage />;
      case 'history':
        return <HistoryPage />;
      case 'projects':
        return <ProjectsPage />;
      case 'vault':
        return <VaultPage />;
      case 'editor':
        return <CodeEditorPage />;
      case 'explore':
        return <ExplorePage />;
      case 'shared':
        return <SharedPage />;
      case 'voice':
        return <VoiceLivePage />;
      case 'image':
        return <ImageStudioPage />;
      case 'scene3d':
        return <Scene3DPage />;
      case 'settings':
        return <SettingsPage />;
      case 'account':
        return <AccountPage />;
      case 'billing':
        return <BillingPage />;
      case 'admin':
        return <AdminDashboardPage />;
      default:
        return <ChatPage />;
    }
  };

  return <Layout>{renderPage()}</Layout>;
};

export function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <ActiveRouteView />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}

export default App;
