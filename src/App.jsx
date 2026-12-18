import { BrowserRouter, Route, Routes, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LibraryProvider } from './context/LibraryContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { Card } from './components/ui';
import {
  BookDetailsPage,
  ConfirmActionPage,
  FinesHistoryPage,
  HelpPage,
  HomeSearchPage,
  LandingPage,
  LibrarianDashboardPage,
  LoginPage,
  MyBooksPage,
  ProfilePage,
  RegisterPage,
  SearchResultsPage,
} from './pages';

function NotFoundPage() {
  return (
    <Card>
      <Card.Header
        title="Page Not Found"
        subtitle="The requested page could not be found in Lumina Library."
      />
      <Card.Body>
        <p>
          Please check the URL or return to <Link to="/">Landing</Link> or{' '}
          <Link to="/home">Home / Search</Link>.
        </p>
      </Card.Body>
    </Card>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <LibraryProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/home"
                  element={
                    <ProtectedRoute requiredRole="student" pageLabel="Home / Search">
                      <HomeSearchPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/search" element={<SearchResultsPage />} />
                <Route
                  path="/books/:id"
                  element={
                    <ProtectedRoute pageLabel="Book Details">
                      <BookDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/confirm"
                  element={
                    <ProtectedRoute pageLabel="Reserve / Borrow Confirmation">
                      <ConfirmActionPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-books"
                  element={
                    <ProtectedRoute pageLabel="My Books">
                      <MyBooksPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/fines"
                  element={
                    <ProtectedRoute pageLabel="Fines & History">
                      <FinesHistoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute pageLabel="your Profile">
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/librarian"
                  element={
                    <ProtectedRoute
                      requiredRole="librarian"
                      pageLabel="the Librarian Dashboard"
                    >
                      <LibrarianDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/help" element={<HelpPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </LibraryProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
