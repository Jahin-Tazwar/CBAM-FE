import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FilePlus, History, Settings, LogOut, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../hooks/useAuth';

const menuItems = [
  { icon: LayoutDashboard, label: 'Overview', path: '/dashboard' },
  { icon: FilePlus, label: 'New Project', path: '/dashboard/new' },
  { icon: History, label: 'Audit History', path: '/dashboard/history' },
  { icon: Settings, label: 'Profile Settings', path: '/dashboard/settings' },
];

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  return (
    <aside className="w-64 bg-white border-r border-gray-200 h-[calc(100vh-64px)] fixed left-0 top-16 hidden lg:flex flex-col">
      <div className="p-6 flex-1 space-y-2">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group",
                isActive 
                  ? "bg-emerald-50 text-emerald-700 font-semibold shadow-sm" 
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <div className="flex items-center gap-3">
                <item.icon size={20} className={cn(isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600")} />
                <span>{item.label}</span>
              </div>
              {isActive && <ChevronRight size={16} />}
            </Link>
          );
        })}
      </div>
      
      <div className="p-6 border-t border-gray-100">
        <button 
          onClick={async () => { await signOut(); navigate('/login'); }}
          className="flex items-center gap-3 w-full px-4 py-3 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all group"
        >
          <LogOut size={20} className="text-gray-400 group-hover:text-red-500" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </aside>
  );
}
