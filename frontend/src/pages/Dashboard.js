import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Package, TrendingUp, Tag, RefreshCw, AlertTriangle, CheckCircle, Info, BarChart3, Clock, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [insights, setInsights] = useState([]);
  const [insightsLoading, setInsightsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    fetchInsights();
    
    const interval = setInterval(() => {
      fetchDashboardData(true);
      fetchInsights(true);
    }, 300000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const userRes = await axios.get(`${API}/user/profile`, { timeout: 60000 });
      setUser(userRes.data);
      if (silent) toast.success('Dashboard atualizado automaticamente');
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      if (!silent) toast.error('Erro ao carregar dados do dashboard');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchInsights = async (silent = false) => {
    try {
      if (!silent) setInsightsLoading(true);
      const response = await axios.get(`${API}/insights/dashboard`, { timeout: 120000 });
      setInsights(response.data.insights || []);
    } catch (error) {
      console.error('Error fetching insights:', error);
      if (!silent) toast.error('Erro ao carregar insights');
    } finally {
      setInsightsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    await fetchInsights();
    setRefreshing(false);
    toast.success('Dashboard atualizado!');
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96" data-testid="loading-spinner">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div data-testid="dashboard-page">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Olá, {user?.nickname || 'Usuário'}!</h1>
          <p className="text-muted-foreground">Confira as novidades e recomendações para sua loja no MercadoLibre.</p>
        </div>
        <Button 
          onClick={handleRefresh} 
          variant="outline"
          disabled={refreshing}
          data-testid="dashboard-refresh-button"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {/* Business Insights */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="bg-card border border-border rounded-xl p-6 shadow-sm mb-8"
      >
        <h2 className="text-xl font-bold text-foreground mb-4">Insights e Recomendações</h2>
        {insightsLoading ? (
          <div className="flex items-center gap-3 py-4">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
            <p className="text-muted-foreground">Carregando insights... (pode levar alguns segundos)</p>
          </div>
        ) : insights.length === 0 ? (
          <div className="py-4">
            <p className="text-muted-foreground mb-2">Não foi possível carregar os insights.</p>
            <Button variant="outline" size="sm" onClick={() => fetchInsights()}>
              Tentar novamente
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {insights.map((insight, index) => {
              const Icon = insight.type === 'warning' ? AlertTriangle : insight.type === 'success' ? CheckCircle : Info;
              const colorClasses = {
                warning: 'border-yellow-500/20 bg-yellow-500/5',
                success: 'border-green-500/20 bg-green-500/5',
                info: 'border-blue-500/20 bg-blue-500/5'
              };
              const iconColors = {
                warning: 'text-yellow-500',
                success: 'text-green-500',
                info: 'text-blue-500'
              };
              
              return (
                <motion.div
                  key={index}
                  variants={itemVariants}
                  className={`p-4 rounded-lg border ${colorClasses[insight.type]} transition-all hover:scale-[1.01]`}
                  data-testid={`insight-${index}`}
                >
                  <div className="flex items-start space-x-3">
                    <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${iconColors[insight.type]}`} />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground mb-1">{insight.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{insight.message}</p>
                      <p className="text-xs font-medium text-foreground">→ {insight.action}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-card border border-border rounded-xl p-6 shadow-sm"
      >
        <h2 className="text-xl font-bold text-foreground mb-4">Acesso Rápido</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <a
            href="/listings"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-view-listings"
          >
            <Package className="w-8 h-8 text-blue-500 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">Meus Anúncios</h3>
            <p className="text-sm text-muted-foreground">Gerencie seus produtos</p>
          </a>
          <a
            href="/promotions"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-check-promotions"
          >
            <Tag className="w-8 h-8 text-purple-500 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">Promoções</h3>
            <p className="text-sm text-muted-foreground">Veja promoções ativas</p>
          </a>
          <a
            href="/sales"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-analyze-sales"
          >
            <BarChart3 className="w-8 h-8 text-green-500 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">Vendas</h3>
            <p className="text-sm text-muted-foreground">Análise de vendas</p>
          </a>
          <a
            href="/daily-analytics"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-daily-analytics"
          >
            <Clock className="w-8 h-8 text-yellow-500 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">Analytics Diário</h3>
            <p className="text-sm text-muted-foreground">Dados do dia</p>
          </a>
          <a
            href="/no-sales"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-no-sales"
          >
            <TrendingUp className="w-8 h-8 text-orange-500 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">Sem Vendas</h3>
            <p className="text-sm text-muted-foreground">Produtos parados</p>
          </a>
          <a
            href="/market-analysis"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-market-analysis"
          >
            <Search className="w-8 h-8 text-cyan-500 mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">Análise de Anúncio</h3>
            <p className="text-sm text-muted-foreground">Performance detalhada</p>
          </a>
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;
