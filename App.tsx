



import React, { useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { ThemeProvider } from './context/ThemeContext';
import Login from './pages/Login';
import Register from './pages/Register';
import PendingApproval from './pages/PendingApproval';
import Home from './pages/Home';
import Profile from './pages/Profile';
import VirtualIdCard from './pages/VirtualIdCard';
import EditProfile from './pages/EditProfile';
import MainLayout from './layouts/MainLayout';
import MyCourse from './pages/MyCourse';
import Financial from './pages/Financial';
import SupportAI from './pages/Help';
import AdminDashboard from './pages/AdminDashboard';
import AdminEditUser from './pages/AdminEditUser';
import ValidateIdCard from './pages/ValidateIdCard';
import ClassSchedule from './pages/ClassSchedule';
import Notifications from './pages/Notifications';
import CourseDetail from './pages/CourseDetail';
import ErrorBoundary from './components/ErrorBoundary';
import UpdateChecker from './components/UpdateChecker';
import Documents from './pages/Documents';


const isProduction = process.env.NODE_ENV === 'production';

const FirebaseConfigWarning: React.FC = () => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-2xl p-8 max-w-3xl w-full text-left">
                {isProduction ? (
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-red-600 mb-4">Erro de Configuração do Servidor</h2>
                        <p className="text-gray-700">O aplicativo não pode se conectar aos serviços de backend.</p>
                        <p className="text-gray-600 mt-2">Por favor, entre em contato com o administrador do sistema.</p>
                    </div>
                ) : (
                    <>
                        <h2 className="text-3xl font-bold text-gray-800 mb-2">Guia de Configuração do Firebase</h2>
                        <p className="text-gray-600 mb-8">
                            Siga estes passos para configurar o backend do "Portal do Aluno" com o Firebase e rodar o projeto localmente.
                        </p>
                        
                        <div className="space-y-6 text-sm text-gray-700">
                            <div>
                                <h3 className="font-bold text-xl text-gray-800 mb-3"><strong className="text-blue-600">Passo 1:</strong> Crie seu Projeto no Firebase</h3>
                                <p>
                                    Acesse <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">console.firebase.google.com</a>, crie uma conta (ou faça login) e inicie um novo projeto.
                                </p>
                            </div>

                             <div>
                                <h3 className="font-bold text-xl text-gray-800 mb-3"><strong className="text-blue-600">Passo 2:</strong> Configure suas Variáveis de Ambiente</h3>
                                <p className="mb-2">
                                    No seu projeto Firebase, vá em "Configurações do Projeto" (ícone de engrenagem) e crie um novo "Aplicativo da Web". O Firebase fornecerá um objeto de configuração com suas chaves.
                                </p>
                                <p className="mb-2">
                                    Crie um arquivo chamado <code>.env.local</code> na raiz do seu projeto e adicione as chaves, como no exemplo abaixo:
                                </p>
                                <pre className="bg-gray-800 text-white p-4 rounded-lg overflow-x-auto"><code>
{`VITE_FIREBASE_API_KEY=sua_chave_aqui
VITE_FIREBASE_AUTH_DOMAIN=seu_dominio_aqui
VITE_FIREBASE_PROJECT_ID=seu_id_de_projeto_aqui
VITE_FIREBASE_STORAGE_BUCKET=seu_storage_bucket_aqui
VITE_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id_aqui
VITE_FIREBASE_APP_ID=seu_app_id_aqui`}
                                </code></pre>
                            </div>

                            <div>
                                <h3 className="font-bold text-xl text-gray-800 mb-3"><strong className="text-blue-600">Passo 3:</strong> Ativar Autenticação e Banco de Dados</h3>
                                <ul className="list-disc list-inside space-y-2 pl-2">
                                    <li>No menu do Firebase, vá para <strong>Authentication</strong>, clique em "Começar" e na aba "Sign-in method", ative o provedor <strong>E-mail/senha</strong>.</li>
                                    <li>Em seguida, vá para <strong>Firestore Database</strong>, clique em "Criar banco de dados" e inicie no <strong>modo de produção</strong>.</li>
                                    <li>Finalmente, vá para <strong>Storage</strong> e clique em "Começar", usando as configurações padrão.</li>
                                </ul>
                            </div>
                            
                            <div>
                                <h3 className="font-bold text-xl text-gray-800 mb-3"><strong className="text-red-500">Passo 4 (Crítico):</strong> Configurar Regras do Firestore</h3>
                                <p className="mb-2">
                                    Esta é a etapa mais importante para a segurança. As regras abaixo garantem que apenas administradores possam aprovar novos usuários, prevenindo que usuários modifiquem o próprio status. No menu <strong>Firestore Database</strong>, vá para a aba <strong>Regras</strong> e substitua o conteúdo existente pelo código abaixo:
                                </p>
                                <pre className="bg-gray-800 text-white p-4 rounded-lg text-xs overflow-x-auto"><code>
{`rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    // Helper function to check if the requesting user is an admin.
    function isAdmin() {
      return exists(/databases/$(database)/documents/profiles/$(request.auth.uid)) &&
             get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.isAdmin == true;
    }

    // --- User Profiles ---
    match /profiles/{userId} {
      // Any authenticated user can read any profile.
      allow read: if request.auth != null;
      
      // A user can only create their own profile and cannot make themselves an admin.
      allow create: if request.auth.uid == userId && request.resource.data.isAdmin == false;

      // An admin can update any field on any user's profile.
      // A regular user can update their own profile but cannot change their own admin or approval status.
      allow update: if (isAdmin()) || 
                     (request.auth.uid == userId &&
                      request.resource.data.isAdmin == resource.data.isAdmin &&
                      request.resource.data.status == resource.data.status);
      
      // Only admins can delete user profiles.
      allow delete: if isAdmin();

      // Users can only manage their own notification statuses.
      match /notificationStatus/{notificationId} {
        allow read, write, delete: if request.auth.uid == userId;
      }

      // Profile Photo Likes subcollection
      match /photoLikes/{likerId} {
        allow read: if request.auth != null;
        allow write, delete: if request.auth != null && request.auth.uid == likerId;
      }
    }
    
    // --- Global Chat ---
    match /chat/{messageId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null &&
                      request.resource.data.userId == request.auth.uid &&
                      request.resource.data.userName is string && request.resource.data.userName.size() > 0 &&
                      request.resource.data.text is string && request.resource.data.text.size() > 0 && request.resource.data.text.size() < 1024 &&
                      (!request.resource.data.keys().has('photoURL') || 
                       request.resource.data.photoURL == null || 
                       request.resource.data.photoURL is string);
      
      // Allow users to delete their own messages, or admins to delete any message
      allow delete: if request.auth != null && (resource.data.userId == request.auth.uid || 
                     (exists(/databases/$(database)/documents/profiles/$(request.auth.uid)) &&
                      get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.isAdmin == true));
      
      // Allow users to update messages (for adding/removing reactions, replies, etc.)
      allow update: if request.auth != null;
    }

    // --- Posts (Mural/Feed) ---
    match /posts/{postId} {
      allow read: if request.auth != null;
      allow create, delete: if isAdmin(); // Only admins can create/delete posts.

      // Comments on posts
      match /comments/{commentId} {
        allow read: if request.auth != null;
        allow create: if request.auth != null;
        allow delete: if request.auth.uid == resource.data.author_uid || isAdmin(); // Author or admin can delete.
      }

      // Reactions to posts
      match /reactions/{userId} {
        allow read: if request.auth != null;
        allow write, delete: if request.auth.uid == userId; // Users manage their own reactions.
      }
    }
    
    // --- Global Notifications ---
    match /notifications/{notificationId} {
        allow read: if request.auth != null;
        allow create, update, delete: if isAdmin(); // Only admins manage global notifications.
    }
  }
}`}
                                </code></pre>
                            </div>
                            
                            <div>
                                <h3 className="font-bold text-xl text-gray-800 mb-3"><strong className="text-red-500">Passo 5 (Crítico):</strong> Configurar Regras do Storage</h3>
                                <p className="mb-2">
                                    Para garantir que os uploads de fotos funcionem corretamente, vá para <strong>Storage</strong>, na aba <strong>Regras</strong>, e substitua o conteúdo pelo código abaixo:
                                </p>
                                <pre className="bg-gray-800 text-white p-4 rounded-lg text-xs overflow-x-auto"><code>
{`rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    
    // FIX: Allow admins to write to any user's profile photo directory.
    // This is required for the admin dashboard functionality to work correctly.
    match /profile-photos/{userId}/{allPaths=**} {
      function isAdmin() {
        return exists(/databases/$(database)/documents/profiles/$(request.auth.uid)) &&
               get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.isAdmin == true;
      }
      
      allow read: if true;
      allow write: if request.auth != null && (request.auth.uid == userId || isAdmin());
    }

    match /posts/{imageName} {
      allow read: if true;
      allow write: if request.auth != null && 
                      exists(/databases/$(database)/documents/profiles/$(request.auth.uid)) &&
                      get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.isAdmin == true;
    }
  }
}`}
                                </code></pre>
                                 <p className="mt-4">
                                    Após concluir todos os passos, reinicie seu servidor de desenvolvimento para que ele leia o arquivo <code>.env.local</code>.
                                </p>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[var(--background)] gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[var(--primary)] border-t-transparent"></div>
        <p className="text-sm text-[var(--muted)]">Carregando aplicativo...</p>
      </div>
    );
  }

  if (user) {
    // FIX: Add a fallback to prevent app crash when user is not found during initial load.
    if (!user.status) {
      return <Navigate to="/login" replace />;
    }
    if (user.status === 'pending') {
      return (
        <Routes>
          <Route path="/" element={<PendingApproval />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      );
    }
    // User is approved, show the main application
    return (
      <MainLayout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/virtual-id" element={<VirtualIdCard />} />
          <Route path="/edit-profile" element={<EditProfile />} />
          <Route path="/my-course" element={<MyCourse />} />
          <Route path="/course/:courseName" element={<CourseDetail />} />
          <Route path="/financial" element={<Financial />} />
          <Route path="/assistant" element={<SupportAI />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/class-schedule" element={<ClassSchedule />} />
          <Route path="/documents" element={<Documents />} />
          {user.isAdmin && (
            <>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/edit-user/:uid" element={<AdminEditUser />} />
            </>
          )}
          <Route path="/validate-id/:data" element={<ValidateIdCard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </MainLayout>
    );
  }

  // No user, show public routes
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/validate-id/:data" element={<ValidateIdCard />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};


const App: React.FC = () => {
    const isFirebaseConfigured = import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID;
    console.log("=== APP MOUNTING ===", "isFirebaseConfigured:", isFirebaseConfigured, "isProduction:", isProduction);

    if (!isFirebaseConfigured && !isProduction) {
        return <FirebaseConfigWarning />;
    }

    return (
        <ErrorBoundary>
            <ThemeProvider>
                <AuthProvider>
                    <NotificationsProvider>
                        <HashRouter>
                            <div className="flex flex-col h-[100dvh] bg-[var(--surface)]">
                                <AppRoutes />
                                <UpdateChecker />
                            </div>

                        </HashRouter>
                    </NotificationsProvider>
                </AuthProvider>
            </ThemeProvider>
        </ErrorBoundary>
    );
}

export default App;