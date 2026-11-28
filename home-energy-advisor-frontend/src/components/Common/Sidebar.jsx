import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home, 
  BarChart3, 
  MessageSquare, 
  Lightbulb, 
  User,
  Zap
} from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  
  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'AI Advisor', href: '/ai-chat', icon: MessageSquare },
    { name: 'Energy Tips', href: '/tips', icon: Lightbulb },
    { name: 'Bill Prediction', href: '/bill-prediction', icon: Zap },
    { name: 'Profile', href: '/profile', icon: User },
  ];

  return (
    <div className="w-64 hidden md:block bg-white dark:bg-neutral-950 border-r border-neutral-200/70 dark:border-neutral-800">
      <nav className="mt-6 px-3">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;
            
            return (
              <li key={item.name}>
                <Link
                  to={item.href}
                  className={`flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                    isActive
                      ? 'text-neutral-900 dark:text-neutral-100 bg-primary-50/70 dark:bg-neutral-900 border border-primary-100 dark:border-neutral-800'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export default Sidebar;