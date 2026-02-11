import React, { useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Search, TrendingUp, TrendingDown, ExternalLink, Loader, 
  Eye, ShoppingCart, Package, Tag, Image, FileText, 
  Truck, AlertTriangle, CheckCircle, Info, Star
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MarketAnalysis = () => {
  const [itemId, setItemId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!itemId.trim()) {
      toast.error('Digite o ID do anúncio');
      return;
    }

    try {
      setLoading(true);
      const response = await axios.get(`${API}/market-analysis/${itemId.trim()}`, { timeout: 60000 });
      setAnalysis(response.data);
      toast.success('Análise completa!');
    } catch (error) {
      console.error('Error analyzing listing:', error);
      toast.error('Erro ao analisar anúncio. Verifique o ID.');
    } finally {
      setLoading(false);
    }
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

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const getRecommendationIcon = (type) => {
    switch (type) {
      case 'warning': return AlertTriangle;
      case 'success': return CheckCircle;
      default: return Info;
    }
  };

  const getRecommendationColor = (type) => {
    switch (type) {
      case 'warning': return 'border-yellow-500/30 bg-yellow-500/10 text-yellow-500';
      case 'success': return 'border-green-500/30 bg-green-500/10 text-green-500';
      default: return 'border-blue-500/30 bg-blue-500/10 text-blue-500';
    }
  };

  return (
    <div data-testid="market-analysis-page">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-foreground mb-2">Análise de Performance do Anúncio</h1>
        <p className="text-muted-foreground">Analise seus anúncios em detalhes e receba recomendações de melhoria</p>
      </div>

      {/* Search Box */}
      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Analisar Anúncio</h2>
        <div className="flex space-x-2">
          <Input
            placeholder="Digite o ID do anúncio (ex: MLB123456789)"
            value={itemId}
            onChange={(e) => setItemId(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
            className="flex-1"
            data-testid="item-id-input"
          />
          <Button onClick={handleAnalyze} disabled={loading} data-testid="analyze-button">
            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span className="ml-2">Analisar</span>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Dica: Você encontra o ID do anúncio na página de listagens ou na URL do seu anúncio no MercadoLibre
        </p>
      </div>

      {analysis && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Header do Produto */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex flex-col md:flex-row gap-6">
              <img
                src={analysis.item.thumbnail || 'https://via.placeholder.com/200'}
                alt={analysis.item.title}
                className="w-full md:w-48 h-48 object-cover rounded-lg"
              />
              <div className="flex-1">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h2 className="text-xl font-bold text-foreground mb-2">{analysis.item.title}</h2>
                    <p className="text-sm text-muted-foreground">ID: {analysis.item.id}</p>
                  </div>
                  <a
                    href={analysis.item.permalink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" size="sm">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Ver no ML
                    </Button>
                  </a>
                </div>
                
                <div className="flex flex-wrap gap-4 items-center">
                  {analysis.promotion.has_promotion ? (
                    <div className="flex items-center gap-2">
                      <span className="text-lg text-muted-foreground line-through">
                        {formatCurrency(analysis.promotion.original_price, analysis.item.currency_id)}
                      </span>
                      <span className="text-3xl font-bold text-green-500">
                        {formatCurrency(analysis.item.price, analysis.item.currency_id)}
                      </span>
                      <span className="bg-red-500 text-white px-2 py-1 rounded-full text-sm font-bold">
                        {analysis.promotion.discount_percentage}% OFF
                      </span>
                    </div>
                  ) : (
                    <span className="text-3xl font-bold text-foreground">
                      {formatCurrency(analysis.item.price, analysis.item.currency_id)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    analysis.item.status === 'active' ? 'bg-green-500/20 text-green-500' : 'bg-yellow-500/20 text-yellow-500'
                  }`}>
                    {analysis.item.status === 'active' ? 'Ativo' : analysis.item.status}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-500">
                    {analysis.item.condition === 'new' ? 'Novo' : 'Usado'}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-500">
                    {analysis.listing_details.type_name}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Métricas de Performance */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card border border-border rounded-xl p-4 text-center"
            >
              <Eye className="w-8 h-8 text-blue-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{analysis.performance.total_visits?.toLocaleString('pt-BR') || 0}</p>
              <p className="text-xs text-muted-foreground">Visitas</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="bg-card border border-border rounded-xl p-4 text-center"
            >
              <ShoppingCart className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{analysis.performance.sold_quantity}</p>
              <p className="text-xs text-muted-foreground">Vendidos</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-card border border-border rounded-xl p-4 text-center"
            >
              <Package className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{analysis.performance.available_quantity}</p>
              <p className="text-xs text-muted-foreground">Disponíveis</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="bg-card border border-border rounded-xl p-4 text-center"
            >
              <TrendingUp className="w-8 h-8 text-purple-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{analysis.performance.conversion_rate}%</p>
              <p className="text-xs text-muted-foreground">Conversão</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 }}
              className="bg-card border border-border rounded-xl p-4 text-center"
            >
              <TrendingDown className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{formatCurrency(analysis.performance.total_revenue, analysis.item.currency_id)}</p>
              <p className="text-xs text-muted-foreground">Receita Total</p>
            </motion.div>
          </div>

          {/* Recomendações */}
          {analysis.recommendations && analysis.recommendations.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-xl p-6"
            >
              <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                Recomendações para Melhorar
              </h3>
              <div className="space-y-3">
                {analysis.recommendations.map((rec, index) => {
                  const Icon = getRecommendationIcon(rec.type);
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`p-4 rounded-lg border ${getRecommendationColor(rec.type)}`}
                    >
                      <div className="flex items-start gap-3">
                        <Icon className="w-5 h-5 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="font-semibold text-foreground">{rec.title}</h4>
                          <p className="text-sm text-muted-foreground">{rec.message}</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Detalhes do Anúncio */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Informações do Anúncio */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-card border border-border rounded-xl p-6"
            >
              <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-500" />
                Detalhes do Anúncio
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span className="text-muted-foreground">Tipo de Anúncio</span>
                  <span className="font-medium text-foreground">{analysis.listing_details.type_name}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span className="text-muted-foreground">Exposição</span>
                  <span className="font-medium text-foreground">{analysis.listing_details.exposure}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span className="text-muted-foreground">Frete Grátis</span>
                  <span className={`font-medium ${analysis.listing_details.free_shipping ? 'text-green-500' : 'text-red-500'}`}>
                    {analysis.listing_details.free_shipping ? 'Sim' : 'Não'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span className="text-muted-foreground">Quantidade de Fotos</span>
                  <span className="font-medium text-foreground">{analysis.listing_details.pictures_count}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span className="text-muted-foreground">Tem Descrição</span>
                  <span className={`font-medium ${analysis.listing_details.has_description ? 'text-green-500' : 'text-red-500'}`}>
                    {analysis.listing_details.has_description ? 'Sim' : 'Não'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border">
                  <span className="text-muted-foreground">Criado em</span>
                  <span className="font-medium text-foreground">{formatDate(analysis.item.date_created)}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-muted-foreground">Última Atualização</span>
                  <span className="font-medium text-foreground">{formatDate(analysis.item.last_updated)}</span>
                </div>
              </div>
            </motion.div>

            {/* Categoria */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-card border border-border rounded-xl p-6"
            >
              <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                <Tag className="w-5 h-5 text-purple-500" />
                Categoria
              </h3>
              {analysis.category && (
                <div className="mb-4">
                  <p className="text-sm text-muted-foreground mb-1">Caminho da Categoria</p>
                  <p className="text-foreground font-medium">{analysis.category.path || analysis.category.name}</p>
                </div>
              )}

              <h4 className="text-md font-semibold text-foreground mb-3 mt-6">Atributos Principais</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {analysis.attributes && analysis.attributes.slice(0, 10).map((attr, index) => (
                  <div key={index} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                    <span className="text-sm text-muted-foreground">{attr.name}</span>
                    <span className="text-sm font-medium text-foreground">{attr.value}</span>
                  </div>
                ))}
                {(!analysis.attributes || analysis.attributes.length === 0) && (
                  <p className="text-muted-foreground text-sm">Nenhum atributo encontrado</p>
                )}
              </div>
            </motion.div>
          </div>

          {/* Galeria de Fotos */}
          {analysis.pictures && analysis.pictures.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-xl p-6"
            >
              <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                <Image className="w-5 h-5 text-green-500" />
                Fotos do Anúncio ({analysis.pictures.length})
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {analysis.pictures.map((pic, index) => (
                  <motion.img
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    src={pic.url}
                    alt={`Foto ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg hover:scale-105 transition-transform cursor-pointer"
                    onClick={() => window.open(pic.url, '_blank')}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {/* Descrição Preview */}
          {analysis.description_preview && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-xl p-6"
            >
              <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-orange-500" />
                Prévia da Descrição
              </h3>
              <p className="text-muted-foreground whitespace-pre-line">{analysis.description_preview}</p>
            </motion.div>
          )}
        </motion.div>
      )}

      {!analysis && !loading && (
        <div className="text-center py-16 bg-card border border-border rounded-xl">
          <Search className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Digite o ID de um Anúncio</h3>
          <p className="text-muted-foreground">
            Analise a performance do seu anúncio e receba recomendações de melhoria
          </p>
        </div>
      )}
    </div>
  );
};

export default MarketAnalysis;
