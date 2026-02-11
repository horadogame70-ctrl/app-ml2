import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  TrendingUp, DollarSign, ShoppingCart, Package, 
  RefreshCw, Clock, Eye, Target, Zap 
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DailyAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchDailyData();
    
    // Atualizar a cada 5 minutos
    const interval = setInterval(fetchDailyData, 300000);
    
    // Atualizar relógio a cada segundo
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => {
      clearInterval(interval);
      clearInterval(clockInterval);
    };
  }, []);

  const fetchDailyData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/daily-analytics`, { timeout: 60000 });
      setData(response.data);
    } catch (error) {
      console.error('Error fetching daily analytics:', error);
      toast.error('Failed to load daily analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDailyData();
    setRefreshing(false);
    toast.success('Daily analytics refreshed!');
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

  const formatTime = (date) => {
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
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
      title: 'Pedidos Hoje',
      value: data?.total_orders || 0,
      icon: ShoppingCart,
      color: 'from-blue-500 to-blue-600',
      subtitle: 'pedidos confirmados'
    },
    {
      title: 'Vendas Hoje',
      value: data?.total_sales || 0,
      icon: Package,
      color: 'from-green-500 to-green-600',
      subtitle: 'itens vendidos'
    },
    {
      title: 'Receita do Dia',
      value: formatCurrency(data?.total_revenue || 0, data?.currency_id),
      icon: DollarSign,
      color: 'from-yellow-500 to-yellow-600',
      subtitle: 'faturamento bruto'
    },
    {
      title: 'Ticket Médio',
      value: formatCurrency(data?.average_order_value || 0, data?.currency_id),
      icon: Target,
      color: 'from-purple-500 to-purple-600',
      subtitle: 'por pedido'
    }
  ];

  const secondaryStats = [
    {
      title: 'Visitas',
      value: data?.total_visits || 0,
      icon: Eye,
      color: 'text-blue-500'
    },
    {
      title: 'Taxa de Conversão',
      value: `${data?.conversion_rate || 0}%`,
      icon: TrendingUp,
      color: 'text-green-500'
    },
    {
      title: 'Produtos Únicos',
      value: data?.unique_products_sold || 0,
      icon: Zap,
      color: 'text-yellow-500'
    }
  ];

  const hourlyData = data?.hourly_data || [];
  const topProducts = data?.top_products || [];

  return (
    <div data-testid="daily-analytics-page">
      {/* Header com relógio */}
      <div className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
              <Clock className="w-10 h-10 text-primary" />
              Daily Analytics
            </h1>
            <p className="text-muted-foreground capitalize">{formatDate(currentTime)}</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="bg-card border border-border rounded-xl px-6 py-3 text-center">
              <p className="text-3xl font-mono font-bold text-primary">{formatTime(currentTime)}</p>
              <p className="text-xs text-muted-foreground">Horário atual</p>
            </div>
            
            <Button 
              onClick={handleRefresh} 
              variant="outline"
              disabled={refreshing}
              data-testid="daily-refresh-button"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </div>
      </div>

      {/* Stats principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-card border border-border rounded-xl p-6 shadow-sm hover:border-primary/50 transition-all"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
              </div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">{stat.title}</h3>
              <p className="text-3xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.subtitle}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Stats secundários */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {secondaryStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card border border-border rounded-xl p-4 flex items-center gap-4"
            >
              <Icon className={`w-8 h-8 ${stat.color}`} />
              <div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.title}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Gráfico de vendas por hora */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-xl p-6 shadow-sm mb-8"
      >
        <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          Vendas por Hora
        </h2>
        {hourlyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={hourlyData}>
              <defs>
                <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="hour"
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '0.5rem',
                  color: 'hsl(var(--foreground))'
                }}
                formatter={(value, name) => [
                  name === 'revenue' ? formatCurrency(value) : value,
                  name === 'revenue' ? 'Receita' : 'Pedidos'
                ]}
              />
              <Area
                type="monotone"
                dataKey="orders"
                stroke="#3b82f6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorOrders)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Nenhuma venda registrada hoje ainda</p>
            <p className="text-sm">Os dados serão exibidos conforme as vendas acontecerem</p>
          </div>
        )}
      </motion.div>

      {/* Top produtos do dia */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-xl p-6 shadow-sm"
      >
        <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-500" />
          Top Produtos do Dia
        </h2>
        {topProducts.length > 0 ? (
          <div className="space-y-4">
            {topProducts.map((product, index) => (
              <motion.div
                key={product.id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-4 p-4 bg-secondary rounded-lg hover:bg-accent transition-colors"
              >
                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                  index === 0 ? 'bg-yellow-500' : 
                  index === 1 ? 'bg-gray-400' : 
                  index === 2 ? 'bg-amber-600' : 'bg-blue-500'
                }`}>
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground line-clamp-1">{product.title}</h3>
                  <p className="text-xs text-muted-foreground">ID: {product.id}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-primary">{product.quantity} vendas</p>
                  <p className="text-sm text-muted-foreground">{formatCurrency(product.revenue, data?.currency_id)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum produto vendido hoje ainda</p>
          </div>
        )}
      </motion.div>

      {/* Mensagem motivacional */}
      {data?.total_orders === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-8 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-primary/20 rounded-xl p-6 text-center"
        >
          <h3 className="text-xl font-bold text-foreground mb-2">🚀 Bom dia!</h3>
          <p className="text-muted-foreground">
            O dia está apenas começando. Suas vendas serão exibidas aqui em tempo real!
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default DailyAnalytics;
