import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Package, Tags, TrendingUp, Settings, Activity, TrendingDown, BarChart3, PackageOpen, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

const Sidebar = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: Home },
    { path: '/listings', label: 'Todos os Anúncios', icon: Package },
    { path: '/regular-listings', label: 'Anúncios Sem Promoção', icon: PackageOpen },
    { path: '/promotions', label: 'Promoções', icon: Tags },
    { path: '/no-sales', label: 'Sem Vendas', icon: TrendingDown },
    { path: '/sales', label: 'Análise de Vendas', icon: TrendingUp },
    { path: '/daily-analytics', label: 'Analytics Diário', icon: Clock },
    { path: '/market-analysis', label: 'Análise de Anúncio', icon: BarChart3 },
    { path: '/settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-background/95 backdrop-blur-xl border-r border-border z-50" data-testid="sidebar">
      <div className="flex flex-col h-full">
        <div className="p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg flex items-center justify-center">
              <Activity className="w-6 h-6 text-zinc-900" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">MercadoLibre</h1>
              <p className="text-xs text-muted-foreground">Painel Brasil</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <motion.div
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-[0_0_15px_rgba(255,255,255,0.1)]'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </motion.div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="px-4 py-3 bg-card rounded-lg border border-border">
            <p className="text-xs text-muted-foreground">Status da API</p>
            <div className="flex items-center space-x-2 mt-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-foreground">Conectado</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
