import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Tag, ExternalLink, TrendingDown, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Promotions = () => {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchPromotions();
  }, []);

  const fetchPromotions = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/promotions`, { timeout: 120000 });
      setPromotions(response.data.promotions || []);
    } catch (error) {
      console.error('Error fetching promotions:', error);
      toast.error('Erro ao carregar promoções');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    // Limpar cache de promoções
    try {
      await axios.post(`${API}/cache/clear/promotions`);
      await axios.post(`${API}/cache/clear/item_prices`);
    } catch (e) {}
    await fetchPromotions();
    setRefreshing(false);
    toast.success('Promoções atualizadas!');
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

  const calculateDiscount = (price, originalPrice) => {
    if (!originalPrice || originalPrice === price) return null;
    return Math.round(((originalPrice - price) / originalPrice) * 100);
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
    <div data-testid="promotions-page">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Promoções Ativas</h1>
          <p className="text-muted-foreground">Veja todos os seus anúncios com campanhas promocionais ativas</p>
        </div>
        <Button 
          onClick={handleRefresh} 
          variant="outline"
          disabled={refreshing}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Total de Promoções</p>
            <p className="text-3xl font-bold text-foreground">{promotions.length}</p>
          </div>
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
            <Tag className="w-8 h-8 text-white" />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64" data-testid="loading-spinner">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : promotions.length === 0 ? (
        <div className="text-center py-16 bg-card border border-border rounded-xl" data-testid="no-promotions-message">
          <Tag className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Nenhuma Promoção Ativa</h3>
          <p className="text-muted-foreground mb-4">Você não tem nenhum anúncio com promoção ativa</p>
          <Button variant="outline" onClick={() => window.location.href = '/listings'}>
            Ver Todos os Anúncios
          </Button>
        </div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {promotions.map((promo) => {
            const discount = promo.discount_percentage || calculateDiscount(promo.price, promo.original_price);
            
            return (
              <motion.div
                key={promo.id}
                variants={itemVariants}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/50 transition-all shadow-sm"
                data-testid={`promotion-${promo.id}`}
              >
                <div className="relative">
                  <img
                    src={promo.thumbnail || 'https://via.placeholder.com/300x200'}
                    alt={promo.title}
                    className="w-full h-48 object-cover"
                  />
                  {discount && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold flex items-center space-x-1">
                      <TrendingDown className="w-4 h-4" />
                      <span>{discount}% OFF</span>
                    </div>
                  )}
                  <div className="absolute top-3 left-3 bg-purple-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                    {promo.promotion_label || `${discount}% Desconto`}
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-semibold text-foreground mb-2 line-clamp-2">{promo.title}</h3>
                  <div className="flex items-center space-x-2 mb-4">
                    {promo.original_price && promo.original_price !== promo.price && (
                      <span className="text-sm text-muted-foreground line-through">
                        {formatCurrency(promo.original_price, promo.currency_id)}
                      </span>
                    )}
                    <span className="text-xl font-bold text-green-500">
                      {formatCurrency(promo.price, promo.currency_id)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-secondary rounded-lg p-3">
                      <p className="text-xs text-muted-foreground mb-1">Vendidos</p>
                      <p className="text-lg font-bold text-foreground">{promo.sold_quantity}</p>
                    </div>
                    <div className="bg-secondary rounded-lg p-3">
                      <p className="text-xs text-muted-foreground mb-1">Disponíveis</p>
                      <p className="text-lg font-bold text-foreground">{promo.available_quantity}</p>
                    </div>
                  </div>
                  <a
                    href={promo.permalink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full"
                    data-testid={`view-promotion-${promo.id}`}
                  >
                    <Button variant="outline" className="w-full">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Ver no MercadoLibre
                    </Button>
                  </a>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};

export default Promotions;
