import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Package, DollarSign, TrendingUp, Tag, RefreshCw, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [insights, setInsights] = useState([]);
  const [ordersRevenue, setOrdersRevenue] = useState(null);
  const [promotionsCount, setPromotionsCount] = useState(null);

  useEffect(() => {
    fetchDashboardData();
    fetchInsights();
    fetchOrdersRevenue();
    fetchPromotionsCount();
    
    const interval = setInterval(() => {
      fetchDashboardData(true);
      fetchInsights(true);
      fetchOrdersRevenue(true);
      fetchPromotionsCount(true);
    }, 300000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [summaryRes, userRes] = await Promise.all([
        axios.get(`${API}/dashboard/summary`),
        axios.get(`${API}/user/profile`)
      ]);
      setSummary(summaryRes.data);
      setUser(userRes.data);
      if (silent) toast.success('Dashboard refreshed automatically');
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      if (!silent) toast.error('Failed to load dashboard data');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchOrdersRevenue = async (silent = false) => {
    try {
      const response = await axios.get(`${API}/orders/revenue`, { timeout: 120000 });
      setOrdersRevenue(response.data);
    } catch (error) {
      console.error('Error fetching orders revenue:', error);
      if (!silent) toast.error('Failed to load orders revenue');
    }
  };

  const fetchPromotionsCount = async (silent = false) => {
    try {
      const response = await axios.get(`${API}/promotions/count`, { timeout: 120000 });
      setPromotionsCount(response.data.count);
    } catch (error) {
      console.error('Error fetching promotions count:', error);
    }
  };

  const fetchInsights = async (silent = false) => {
    try {
      const response = await axios.get(`${API}/insights/dashboard`);
      setInsights(response.data.insights || []);
    } catch (error) {
      console.error('Error fetching insights:', error);
      if (!silent) toast.error('Failed to load insights');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    await fetchInsights();
    await fetchOrdersRevenue();
    await fetchPromotionsCount();
    setRefreshing(false);
    toast.success('Dashboard refreshed!');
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

  const formatCurrency = (value, currency = 'BRL') => {
    if (value === null || value === undefined) return 'R$ 0,00';
    const safeCurrency = currency || 'BRL';
    try {
      return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: safeCurrency
      }).format(value);
    } catch (e) {
      return `R$ ${Number(value).toFixed(2).replace('.', ',')}`;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96" data-testid="loading-spinner">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const stats = [
    {
      title: 'Active Listings',
      value: summary?.total_listings || 0,
      subtitle: summary?.total_inactive > 0 ? `Inactive: ${summary.total_inactive}` : null,
      icon: Package,
      color: 'from-blue-500 to-blue-600',
      testId: 'stat-total-listings'
    },
    {
      title: 'Total Sales',
      value: summary?.total_sales || 0,
      icon: TrendingUp,
      color: 'from-green-500 to-green-600',
      testId: 'stat-total-sales'
    },
    {
      title: 'Paid Orders Revenue',
      value: ordersRevenue ? formatCurrency(ordersRevenue.total_revenue || 0, ordersRevenue.currency_id || summary?.currency_id) : 'Loading...',
      subtitle: ordersRevenue?.gross_revenue ? `Gross: ${formatCurrency(ordersRevenue.gross_revenue, ordersRevenue.currency_id)}` : null,
      icon: DollarSign,
      color: 'from-yellow-500 to-yellow-600',
      testId: 'stat-orders-revenue'
    },
    {
      title: 'Active Promotions',
      value: promotionsCount !== null ? promotionsCount : 'Loading...',
      subtitle: promotionsCount !== null ? 'Price discounts' : null,
      icon: Tag,
      color: 'from-purple-500 to-purple-600',
      testId: 'stat-active-promotions'
    }
  ];

  return (
    <div data-testid="dashboard-page">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Welcome back, {user?.nickname || 'User'}!</h1>
          <p className="text-muted-foreground">Here's what's happening with your MercadoLibre store today.</p>
        </div>
        <Button 
          onClick={handleRefresh} 
          variant="outline"
          disabled={refreshing}
          data-testid="dashboard-refresh-button"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.title}
              variants={itemVariants}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="bg-card border border-border rounded-xl p-6 shadow-sm hover:border-primary/50 transition-colors"
              data-testid={stat.testId}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">{stat.title}</h3>
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              {stat.subtitle && (
                <p className="text-xs text-muted-foreground mt-1">{stat.subtitle}</p>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-card border border-border rounded-xl p-6 shadow-sm mb-8"
      >
        <h2 className="text-xl font-bold text-foreground mb-4">Business Insights & Recommendations</h2>
        {insights.length === 0 ? (
          <p className="text-muted-foreground">Loading insights...</p>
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
                <div
                  key={index}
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
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-card border border-border rounded-xl p-6 shadow-sm"
      >
        <h2 className="text-xl font-bold text-foreground mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="/listings"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-view-listings"
          >
            <Package className="w-8 h-8 text-primary mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">View All Listings</h3>
            <p className="text-sm text-muted-foreground">Browse and manage your products</p>
          </a>
          <a
            href="/promotions"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-check-promotions"
          >
            <Tag className="w-8 h-8 text-primary mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">Check Promotions</h3>
            <p className="text-sm text-muted-foreground">See active promotional campaigns</p>
          </a>
          <a
            href="/sales"
            className="p-4 bg-secondary rounded-lg hover:bg-accent transition-colors group"
            data-testid="quick-action-analyze-sales"
          >
            <TrendingUp className="w-8 h-8 text-primary mb-2 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-foreground mb-1">Analyze Sales</h3>
            <p className="text-sm text-muted-foreground">View detailed sales analytics</p>
          </a>
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;