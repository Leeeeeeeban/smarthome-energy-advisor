import React from 'react';
import { Zap, Bell, User } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../../contexts/AuthContext';

const Header = () => {
  const { user, logout } = useAuth();

  return (
    <header className="glass border-b border-neutral-200/70 dark:border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="rounded-lg bg-primary-100 p-2">
              <Zap className="h-6 w-6 text-primary-600" />
            </div>
            <span className="ml-3 text-xl font-semibold text-neutral-900 dark:text-neutral-50" style={{ fontFamily: 'Playfair Display, serif' }}>Energy Advisor</span>
          </div>

          <div className="flex items-center space-x-3">
            <ThemeToggle />
            <button className="p-2 text-neutral-400 hover:text-neutral-500">
              <Bell className="h-6 w-6" />
            </button>
            
            <div className="relative">
              <button className="flex items-center space-x-2 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100">
                <User className="h-6 w-6" />
                <span>{user?.email}</span>
              </button>
            </div>

            <button
              onClick={logout}
              className="btn-secondary text-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;