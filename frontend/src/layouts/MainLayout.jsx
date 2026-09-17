import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Box,
  Warehouse,
  Users,
  Truck,
  ClipboardList,
  LogOut,
  Package,
  Menu,
  X,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ConfirmationModal from '../components/ui/ConfirmationModal';

const MainLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 15) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { name: 'Sản phẩm', path: '/products', icon: <Box size={18} /> },
    { name: 'Kho bãi', path: '/warehouses', icon: <Warehouse size={18} /> },
    { name: 'Nhà cung cấp', path: '/suppliers', icon: <Truck size={18} /> },
    { name: 'Nhập xuất tồn', path: '/inventory', icon: <Package size={18} /> },
    { name: 'Kiểm kê báo cáo', path: '/reports', icon: <ClipboardList size={18} /> },
  ];

  if (user?.role === 'admin') {
    navItems.push({ name: 'Người dùng', path: '/users', icon: <Users size={18} /> });
  }

  const currentPageName = navItems.find(item => item.path === location.pathname)?.name || 'Trang chủ';

  return (
    <div className={`min-h-screen flex flex-col overflow-x-hidden font-sans selection:bg-[#000000]/12 selection:text-[#000000] transition-colors duration-300 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'} bg-transparent`}>
      
      <header className={`fixed z-50 transition-all duration-500 ease-in-out inset-x-0 mx-auto w-[calc(100%-2rem)] max-w-[1500px] border shadow-2xl ${
        isScrolled 
          ? `top-2 rounded-2xl backdrop-blur-2xl ${
              isDarkMode 
                ? 'bg-slate-950/70 border-white/5 shadow-black/50' 
                : 'bg-white/70 border-[#000000]/10 shadow-slate-200/40'
            }`
          : `top-4 rounded-[24px] backdrop-blur-xl ${
              isDarkMode 
                ? 'bg-slate-900/40 border-white/5 shadow-black/30' 
                : 'bg-white/40 border-white/40 shadow-slate-200/20'
            }`
      }`}>
        <div className={`flex items-center justify-between px-4 sm:px-6 lg:px-8 transition-all duration-500 ${isScrolled ? 'h-16' : 'h-20'}`}>
          
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="xl:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:scale-105 active:scale-95 transition-transform"
            >
              <Menu size={20} />
            </button>

            <Link to="/dashboard" className="flex items-center gap-2.5 sm:gap-3">
              <div className="bg-gradient-to-br from-[#000000] to-[#000000] p-2 sm:p-2.5 rounded-xl shadow-lg shadow-[#000000]/20 shrink-0">
                <Package size={20} className="text-white" strokeWidth={2.5} />
              </div>
              <span className={`font-black text-lg sm:text-xl tracking-tighter whitespace-nowrap hidden xs:block ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                QL KHO <span className="text-[#000000]">PRO</span>
              </span>
            </Link>
          </div>

          <nav className="hidden xl:flex items-center gap-1 2xl:gap-1.5 flex-1 justify-center px-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`group relative flex items-center px-3 2xl:px-4 py-2 2xl:py-2.5 rounded-xl transition-all duration-300 ${
                    isActive
                    ? 'bg-gradient-to-r from-[#000000] to-[#000000] text-white shadow-lg shadow-[#000000]/25 scale-[1.02]'
                    : isDarkMode
                      ? 'text-slate-450 hover:bg-white/5 hover:text-white'
                      : 'text-slate-600 hover:bg-black/5 hover:text-slate-900'
                  }`}
                >
                  <div className={`${isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#000000] transition-colors duration-305'}`}>
                    {item.icon}
                  </div>
                  <span className="ml-2 2xl:ml-2.5 font-bold tracking-tight text-xs 2xl:text-sm whitespace-nowrap">
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <button
              onClick={toggleTheme}
              className={`p-2 sm:p-2.5 rounded-xl transition-all duration-300 hover:scale-105 active:scale-95 ${isDarkMode ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700' : 'bg-[#000000]/10 text-[#000000] hover:bg-[#000000]/20'}`}
              title={isDarkMode ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="hidden md:flex items-center gap-2.5 sm:gap-3 group">
              <div className="text-right">
                <p className={`text-sm font-black leading-none group-hover:text-[#000000] transition-colors ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{user?.username}</p>
                <p className={`text-[10px] mt-1 font-black uppercase tracking-tighter px-1.5 py-0.5 rounded inline-block ${isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-400'}`}>{user?.role}</p>
              </div>
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-[#000000] to-[#000000] rounded-xl flex items-center justify-center text-white font-black shadow-md ring-2 ring-white/50 text-sm sm:text-base">
                {user?.username?.[0].toUpperCase()}
              </div>
            </div>

            <button
              onClick={() => setIsLogoutModalOpen(true)}
              className={`p-2 sm:p-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 ${isDarkMode ? 'text-slate-400 hover:bg-rose-900/30 hover:text-rose-450' : 'text-slate-550 hover:bg-rose-50 hover:text-rose-600'}`}
              title="Đăng xuất"
            >
              <LogOut size={18} />
            </button>
          </div>

        </div>
      </header>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeMobileMenu}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 xl:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className={`fixed top-0 left-0 h-screen w-72 z-50 flex flex-col shadow-2xl backdrop-blur-2xl xl:hidden ${
                isDarkMode 
                  ? 'bg-slate-950/70 border-r border-white/5' 
                  : 'bg-white/70 border-r border-slate-200/50'
              }`}
            >
              <div className={`h-20 flex items-center justify-between px-6 border-b ${isDarkMode ? 'border-white/5' : 'border-slate-100'}`}>
                <span className={`font-black text-xl tracking-tighter ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>QL KHO <span className="text-[#000000]">PRO</span></span>
                <button onClick={closeMobileMenu} className="p-2 text-slate-400 hover:scale-110 active:scale-90 transition-transform">
                  <X size={20} />
                </button>
              </div>

              <div className={`p-6 pb-2 border-b ${isDarkMode ? 'border-white/5' : 'border-slate-100'}`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#000000] to-[#000000] rounded-xl flex items-center justify-center text-white text-lg font-black shadow-md">
                    {user?.username?.[0].toUpperCase()}
                  </div>
                  <div>
                    <p className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{user?.username}</p>
                    <p className="text-xs text-slate-455 font-bold uppercase">{user?.role}</p>
                  </div>
                </div>
              </div>

              <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
                {navItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={closeMobileMenu}
                      className={`flex items-center px-4 py-3 rounded-xl transition-all ${
                        isActive
                        ? 'bg-[#000000] text-white shadow-md'
                        : isDarkMode
                          ? 'text-slate-400 hover:bg-white/5 hover:text-white'
                          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <div className={`${isActive ? 'text-white' : 'text-slate-400'}`}>
                        {item.icon}
                      </div>
                      <span className="ml-3 font-bold">{item.name}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className={`p-4 border-t ${isDarkMode ? 'border-white/5' : 'border-slate-100'}`}>
                <button
                  onClick={() => {
                    closeMobileMenu();
                    setIsLogoutModalOpen(true);
                  }}
                  className="flex items-center w-full px-4 py-3 rounded-xl transition-all text-rose-500 hover:bg-rose-500/10 font-bold"
                >
                  <LogOut size={18} className="mr-3" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="flex-1 w-full flex flex-col relative pt-28">
        <div className="px-4 sm:px-6 lg:px-10 pt-6 pb-2 max-w-[1500px] w-full mx-auto">
          <div className="flex flex-col">
            <h1 className={`text-2xl sm:text-3xl font-black tracking-tight uppercase ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              {currentPageName}
            </h1>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
              <p className="text-xs text-slate-400 font-black uppercase tracking-[0.15em]">Hệ thống trực tuyến</p>
            </div>
          </div>
        </div>

        <div className="flex-1 p-4 sm:p-6 lg:p-10 transition-colors duration-300">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="max-w-[1500px] w-full mx-auto"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <ConfirmationModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogout}
        title="Xác nhận đăng xuất"
        message="Bạn có chắc chắn muốn đăng xuất khỏi hệ thống không?"
        confirmText="Đăng xuất"
        cancelText="Hủy"
        type="danger"
      />

    </div>
  );
};

export default MainLayout;
