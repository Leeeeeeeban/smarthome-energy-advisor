import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { testConnection } from "./services/api";
import Header from "./components/Common/Header";
import Sidebar from "./components/Common/Sidebar";
import Login from "./components/Auth/Login";
import Signup from "./components/Auth/Signup";
import Dashboard from "./components/Dashboard/Dashboard";
import EnergyTips from "./components/Dashboard/EnergyTips";
import EnergyAnalytics from "./components/Dashboard/EnergyAnalytics";
import AIChat from "./components/Dashboard/AIChat";
import BillPrediction from "./components/Dashboard/BillPrediction";
import UserProfile from "./components/Profile/UserProfile";
import LoadingSpinner from "./components/Common/LoadingSpinner";


const ConnectionTest = () => {
  const [status, setStatus] = React.useState('testing');

  useEffect(() => {
    const checkConnection = async () => {
      try {
        console.log('Testing connection to backend...');
        await testConnection();
        setStatus('connected');
      } catch (error) {
        console.error('Connection failed:', error);
        setStatus('failed');
      }
    };

    checkConnection();
  }, []);

  if (status === 'testing') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Testing backend connection...</p>
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md p-6 bg-red-50 rounded-lg">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-red-800 mb-2">Backend Connection Failed</h2>
          <p className="text-red-600 mb-4">
            Unable to connect to the backend server. Please make sure:
          </p>
          <ul className="text-left text-red-600 text-sm space-y-2 mb-4">
            <li>• Backend is running on port 5000</li>
            <li>• You can access http://localhost:5000/api/health</li>
            <li>• There are no CORS issues</li>
          </ul>
          <button 
            onClick={() => window.location.reload()}
            className="btn-primary"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return null;
};
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return user ? children : <Navigate to="/login" />;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return !user ? children : <Navigate to="/login" />;
};

const AppLayout = () => {
  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6 lg:p-8">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/analytics" element={<EnergyAnalytics />} />
            <Route path="/ai-chat" element={<AIChat />} />
            <Route path="/tips" element={<EnergyTips />} />
            <Route path="/bill-prediction" element={<BillPrediction />} />
            <Route path="/profile" element={<UserProfile />} />
            <Route path="/" element={<Navigate to="/dashboard" />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

function App() {
  const [connectionChecked, setConnectionChecked] = React.useState(false);

  useEffect(() => {
    const checkConnection = async () => {
      try {
        await testConnection();
        setConnectionChecked(true);
      } catch (error) {
        setConnectionChecked(true); // Continue anyway, show error in UI
      }
    };

    checkConnection();
  }, []);

  if (!connectionChecked) {
    return <ConnectionTest />;
  }

  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicRoute>
                <Signup />
              </PublicRoute>
            }
          />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
