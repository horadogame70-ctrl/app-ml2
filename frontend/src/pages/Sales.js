import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { TrendingUp, DollarSign, Package, Award, RefreshCw, Download, Calendar, Filter } from 'lucide-react';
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
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Sales = () => {
  const [salesData, setSalesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterPeriod, setFilterPeriod] = useState('all');

  useEffect(() => {
    fetchSalesData();
  }, []);

  const getDateRange = (period) => {
    const today = new Date();
    let from = '';
    let to = today.toISOString().split('T')[0];
    
    switch(period) {
      case 'today':
        from = to;
        break;
      case '7days':
        const week = new Date(today);
        week.setDate(week.getDate() - 7);
        from = week.toISOString().split('T')[0];
        break;
      case '30days':
        const month = new Date(today);
        month.setDate(month.getDate() - 30);
        from = month.toISOString().split('T')[0];
        break;
      case '90days':
        const quarter = new Date(today);
        quarter.setDate(quarter.getDate() - 90);
        from = quarter.toISOString().split('T')[0];
        break;
      case 'custom':
        from = dateFrom;
        to = dateTo;
        break;
      default:
        from = '';
        to = '';
    }
    
    return { from, to };
  };

  const fetchSalesData = async (period = filterPeriod) => {
    try {
      setLoading(true);
      const { from, to } = getDateRange(period);
      
      let url = `${API}/sales`;
      const params = new URLSearchParams();
      if (from) params.append('date_from', from);
      if (to) params.append('date_to', to);
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const response = await axios.get(url, { timeout: 120000 });
      setSalesData(response.data);
    } catch (error) {
      console.error('Error fetching sales data:', error);
      toast.error('Erro ao carregar dados de vendas');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (period) => {
    setFilterPeriod(period);
    fetchSalesData(period);
  };

  const handleCustomFilter = () => {
    if (dateFrom && dateTo) {
      setFilterPeriod('custom');
      fetchSalesData('custom');
    } else {
      toast.error('Selecione as duas datas');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchSalesData();
    setRefreshing(false);
    toast.success('Dados de vendas atualizados!');
  };

  const exportSalesToCSV = () => {
    const headers = ['Rank', 'ID', 'Title', 'Sold Quantity', 'Price', 'Revenue'];
    const csvContent = [
      headers.join(','),
      ...(salesData?.top_selling_items || []).map((item, index) => [
        index + 1,
        item.id,
        `"${(item.title || '').replace(/"/g, '""')}"`,
        item.sold_quantity || item.quantity,
        item.price,
        item.revenue
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('Relatório de vendas exportado!');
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

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96" data-testid="loading-spinner">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const stats = [
    {
      title: 'Total de Vendas',
      value: salesData?.total_sales || 0,
      icon: Package,
      color: 'from-blue-500 to-blue-600',
      testId: 'sales-total-sales'
    },
    {
      title: 'Receita Total',
      value: formatCurrency(salesData?.total_revenue || 0, salesData?.currency_id),
      icon: DollarSign,
      color: 'from-green-500 to-green-600',
      testId: 'sales-total-revenue'
    },
    {
      title: 'Total de Pedidos',
      value: salesData?.total_orders || 0,
      icon: TrendingUp,
      color: 'from-yellow-500 to-yellow-600',
      testId: 'sales-total-orders'
    },
    {
      title: 'Average Order',
      value: formatCurrency(salesData?.average_price || 0, salesData?.currency_id),
      icon: Award,
      color: 'from-purple-500 to-purple-600',
      testId: 'sales-average-order'
    }
  ];

  const topItems = salesData?.top_selling_items?.slice(0, 8) || [];
  const chartData = topItems.map(item => ({
    name: (item.title || '').substring(0, 20) + ((item.title || '').length > 20 ? '...' : ''),
    sales: item.sold_quantity || item.quantity || 0,
    revenue: item.revenue || 0
  }));

  const dailyData = salesData?.daily_data || [];

  return (
    <div data-testid="sales-page">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Sales Analytics</h1>
          <p className="text-muted-foreground">
            Track your sales performance and top-selling products
            {salesData?.date_from && salesData?.date_to && (
              <span className="ml-2 text-primary">
                ({salesData.date_from} to {salesData.date_to})
              </span>
            )}
          </p>
        </div>
        <div className="flex space-x-2">
          <Button 
            onClick={exportSalesToCSV} 
            variant="outline"
            disabled={!salesData || salesData.top_selling_items?.length === 0}
            data-testid="export-sales-button"
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button 
            onClick={handleRefresh} 
            variant="outline"
            disabled={refreshing}
            data-testid="sales-refresh-button"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filtros de Período */}
      <div className="bg-card border border-border rounded-xl p-4 mb-6">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Período:</span>
          </div>
          
          <div className="flex gap-2 flex-wrap">
            {[
              { value: 'all', label: 'Todo período' },
              { value: 'today', label: 'Hoje' },
              { value: '7days', label: '7 dias' },
              { value: '30days', label: '30 dias' },
              { value: '90days', label: '90 dias' }
            ].map((option) => (
              <Button
                key={option.value}
                variant={filterPeriod === option.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleFilterChange(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
          
          <div className="flex items-center gap-2 ml-auto">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-1.5 text-sm bg-secondary border border-border rounded-md text-foreground"
            />
            <span className="text-muted-foreground">até</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-1.5 text-sm bg-secondary border border-border rounded-md text-foreground"
            />
            <Button size="sm" onClick={handleCustomFilter}>
              Filtrar
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4 }}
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
            </motion.div>
          );
        })}
      </div>

      {/* Gráfico de vendas diárias */}
      {dailyData.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-xl p-6 shadow-sm mb-8"
        >
          <h2 className="text-xl font-bold text-foreground mb-6">Vendas por Dia</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="date"
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickFormatter={(value) => value.substring(5)}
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
                  name === 'revenue' ? 'Receita' : 'Vendas'
                ]}
              />
              <Line type="monotone" dataKey="sales" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6' }} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-7 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-4 bg-card border border-border rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-xl font-bold text-foreground mb-6">Top Selling Products</h2>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '0.5rem',
                    color: 'hsl(var(--foreground))'
                  }}
                />
                <Bar dataKey="sales" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-16 text-muted-foreground">No sales data available for this period</div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-3 bg-card border border-border rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-xl font-bold text-foreground mb-6">Sales Distribution</h2>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="sales"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '0.5rem',
                    color: 'hsl(var(--foreground))'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-16 text-muted-foreground">No sales data available</div>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-xl p-6 shadow-sm"
      >
        <h2 className="text-xl font-bold text-foreground mb-6">Top Performing Products</h2>
        <div className="space-y-4">
          {topItems.slice(0, 5).map((item, index) => (
            <div
              key={item.id || index}
              className="flex items-center space-x-4 p-4 bg-secondary rounded-lg hover:bg-accent transition-colors"
              data-testid={`top-product-${index}`}
            >
              <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
                #{index + 1}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-foreground line-clamp-1">{item.title}</h3>
                <p className="text-xs text-muted-foreground">ID: {item.id}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-foreground">{item.sold_quantity || item.quantity} vendidos</p>
                <p className="text-xs text-muted-foreground">{formatCurrency(item.revenue, salesData?.currency_id)}</p>
              </div>
            </div>
          ))}
        </div>
        {topItems.length === 0 && (
          <div className="text-center py-8 text-muted-foreground" data-testid="no-sales-message">
            No sales data available for this period
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Sales;
