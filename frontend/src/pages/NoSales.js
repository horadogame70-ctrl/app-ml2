import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { AlertCircle, ExternalLink, TrendingDown, RefreshCw, Download, Calendar, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const NoSales = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [daysPeriod, setDaysPeriod] = useState(30);
  const [stats, setStats] = useState({ total: 0, checked_items: 0 });

  useEffect(() => {
    fetchNoSalesListings();
  }, [daysPeriod]);

  const fetchNoSalesListings = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/listings/no-sales`, {
        params: { days: daysPeriod }
      });
      setListings(response.data.listings || []);
      setStats({
        total: response.data.total || 0,
        checked_items: response.data.checked_items || 0
      });
    } catch (error) {
      console.error('Error fetching no-sales listings:', error);
      toast.error('Erro ao carregar anúncios sem vendas');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchNoSalesListings();
    setRefreshing(false);
    toast.success('Dados atualizados!');
  };

  const exportToCSV = () => {
    const headers = ['ID', 'Title', 'Price', 'Currency', 'Available', 'Status', 'Created', 'Condition'];
    const csvContent = [
      headers.join(','),
      ...listings.map(item => [
        item.id,
        `"${item.title.replace(/"/g, '""')}"`,
        item.price,
        item.currency_id,
        item.available_quantity,
        item.status,
        formatDate(item.date_created),
        item.condition
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `no_sales_listings_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('CSV exportado com sucesso!');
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

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('pt-BR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDaysOld = (dateString) => {
    if (!dateString) return 0;
    const created = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - created);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div data-testid="no-sales-page">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Sem Vendas - Anúncios com Baixa Performance</h1>
          <p className="text-muted-foreground">Identifique produtos que precisam de atenção ou otimização</p>
        </div>
        <div className="flex space-x-2">
          <Button 
            onClick={exportToCSV} 
            variant="outline"
            disabled={listings.length === 0}
            data-testid="export-no-sales-button"
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
          <Button 
            onClick={handleRefresh} 
            variant="outline"
            disabled={refreshing}
            data-testid="refresh-no-sales-button"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Anúncios sem Vendas</p>
            <AlertCircle className="w-5 h-5 text-yellow-500" />
          </div>
          <p className="text-3xl font-bold text-foreground">{stats.total}</p>
          <p className="text-xs text-muted-foreground mt-1">De {stats.checked_items} verificados</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Período de Tempo</p>
            <Calendar className="w-5 h-5 text-blue-500" />
          </div>
          <Select value={daysPeriod.toString()} onValueChange={(val) => setDaysPeriod(parseInt(val))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="60">Últimos 60 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-muted-foreground">Receita Potencial</p>
            <DollarSign className="w-5 h-5 text-green-500" />
          </div>
          <p className="text-3xl font-bold text-foreground">
            {formatCurrency(
              listings.reduce((sum, item) => sum + (item.price * item.available_quantity), 0),
              listings[0]?.currency_id || 'BRL'
            )}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Valor total em estoque</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64" data-testid="loading-spinner">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16 bg-card border border-border rounded-xl" data-testid="no-listings-message">
          <TrendingDown className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Ótimas Notícias!</h3>
          <p className="text-muted-foreground mb-4">Todos os seus anúncios ativos têm vendas. Continue assim!</p>
        </div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-4"
        >
          {listings.map((listing) => {
            const daysOld = getDaysOld(listing.date_created);
            const isVeryOld = daysOld > 90;
            
            return (
              <motion.div
                key={listing.id}
                variants={itemVariants}
                whileHover={{ scale: 1.01 }}
                className="bg-card border border-border rounded-xl p-6 hover:border-yellow-500/50 transition-all"
                data-testid={`no-sales-listing-${listing.id}`}
              >
                <div className="flex items-start space-x-4">
                  <img
                    src={listing.thumbnail || 'https://via.placeholder.com/100'}
                    alt={listing.title}
                    className="w-24 h-24 object-cover rounded-lg"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <AlertCircle className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                          <h3 className="text-lg font-semibold text-foreground line-clamp-2">
                            {listing.title}
                          </h3>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">ID: {listing.id}</p>
                      </div>
                      <a
                        href={listing.permalink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-4"
                        data-testid={`view-listing-${listing.id}`}
                      >
                        <Button variant="outline" size="sm">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </a>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Preço</p>
                        <p className="text-sm font-semibold text-foreground">
                          {formatCurrency(listing.price, listing.currency_id)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Disponível</p>
                        <p className="text-sm font-semibold text-foreground">{listing.available_quantity}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Status</p>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            listing.status === 'active'
                              ? 'bg-green-500/10 text-green-500'
                              : 'bg-yellow-500/10 text-yellow-500'
                          }`}
                        >
                          {listing.status === 'active' ? 'Ativo' : listing.status}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Publicado</p>
                        <p className="text-sm font-semibold text-foreground">{formatDate(listing.date_created)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Idade</p>
                        <p className={`text-sm font-semibold ${isVeryOld ? 'text-red-500' : 'text-yellow-500'}`}>
                          {daysOld} dias
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                      <p className="text-xs text-yellow-600 dark:text-yellow-400">
                        <strong>Sugestão:</strong> Considere atualizar o título, melhorar as fotos, ajustar o preço ou adicionar promoções para aumentar a visibilidade.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};

export default NoSales;
