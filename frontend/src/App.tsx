import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Projects from './pages/Projects';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import FullscreenLoading from './components/FullscreenLoading';
import { ToastProvider } from './utils/toast';
import './App.css';

const Editor = lazy(() => import('./pages/Editor'));
const Stats = lazy(() => import('./pages/Stats'));

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <Router>
          <div className="App">
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<Login />} />
              <Route 
                path="/projects" 
                element={
                  <ProtectedRoute>
                    <Projects />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/editor/:projectId" 
                element={
                  <ProtectedRoute>
                    <ErrorBoundary>
                      <Suspense fallback={<FullscreenLoading />}>
                        <Editor />
                      </Suspense>
                    </ErrorBoundary>
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/stats/:projectId" 
                element={
                  <ProtectedRoute>
                    <ErrorBoundary>
                      <Suspense fallback={<FullscreenLoading />}>
                        <Stats />
                      </Suspense>
                    </ErrorBoundary>
                  </ProtectedRoute>
                } 
              />
            </Routes>
          </div>
        </Router>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
