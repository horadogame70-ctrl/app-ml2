import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Package, ExternalLink, Calendar, RefreshCw, Download, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RegularListings = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  useEffect(() => {
    fetchRegularListings();
  }, [currentPage]);

  const fetchRegularListings = async () => {
    try {
      setLoading(true);
      const offset = (currentPage - 1) * itemsPerPage;
      const response = await axios.get(`${API}/listings/without-promotions`, {
        params: { offset, limit: itemsPerPage }
      });
      setListings(response.data.listings || []);
      setTotal(response.data.total || 0);
    } catch (error) {
      console.error('Error fetching regular listings:', error);
      toast.error('Erro ao carregar anúncios sem promoção');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchRegularListings();
    setRefreshing(false);
    toast.success('Anúncios atualizados!');
  };

  const exportToCSV = () => {
    const headers = ['ID', 'Título', 'Preço', 'Moeda', 'Disponível', 'Vendidos', 'Status', 'Criado'];
    const csvContent = [
      headers.join(','),
      ...listings.map(item => [
        item.id,
        `"${item.title.replace(/"/g, '""')}"`,
        item.price,
        item.currency_id,
        item.available_quantity,
        item.sold_quantity,
        item.status,
        formatDate(item.date_created)
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anuncios_sem_promocao_${new Date().toISOString().split('T')[0]}.csv`;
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

  const totalPages = Math.ceil(total / itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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
    <div data-testid="regular-listings-page">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Anúncios Sem Promoção</h1>
          <p className="text-muted-foreground">Anúncios que não têm promoções ativas</p>
        </div>
        <div className="flex space-x-2">
          <Button 
            onClick={exportToCSV} 
            variant="outline"
            disabled={listings.length === 0}
            data-testid="export-regular-button"
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
          <Button 
            onClick={handleRefresh} 
            variant="outline"
            disabled={refreshing}
            data-testid="refresh-regular-button"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Total de Anúncios Sem Promoção</p>
            <p className="text-3xl font-bold text-foreground">{total}</p>
          </div>
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
            <Package className="w-8 h-8 text-white" />
          </div>
        </div>
        {totalPages > 1 && (
          <div className="mt-4 text-sm text-muted-foreground">
            Mostrando <span className="font-semibold text-foreground">{((currentPage - 1) * itemsPerPage) + 1}-{Math.min(currentPage * itemsPerPage, total)}</span> de{' '}
            <span className="font-semibold text-foreground">{total}</span> anúncios (Página {currentPage} de {totalPages})
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64" data-testid="loading-spinner">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16 bg-card border border-border rounded-xl" data-testid="no-listings-message">
          <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Nenhum Anúncio Sem Promoção</h3>
          <p className="text-muted-foreground mb-4">Todos os seus anúncios têm promoções ativas</p>
        </div>
      ) : (
        <>
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-4"
          >
            {listings.map((listing) => (
              <motion.div
                key={listing.id}
                variants={itemVariants}
                whileHover={{ scale: 1.01 }}
                className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all"
                data-testid={`regular-listing-${listing.id}`}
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
                        <h3 className="text-lg font-semibold text-foreground mb-1 line-clamp-2">
                          {listing.title}
                        </h3>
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
                        <div className="flex items-center space-x-1">
                          <p className={`text-sm font-semibold ${listing.available_quantity <= 5 && listing.available_quantity > 0 ? 'text-yellow-500' : listing.available_quantity === 0 ? 'text-red-500' : 'text-foreground'}`}>
                            {listing.available_quantity}
                          </p>
                          {listing.available_quantity <= 5 && listing.available_quantity > 0 && (
                            <AlertTriangle className="w-3 h-3 text-yellow-500" />
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Vendidos</p>
                        <p className="text-sm font-semibold text-green-500">{listing.sold_quantity}</p>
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
                        <p className="text-xs text-muted-foreground mb-1 flex items-center">
                          <Calendar className="w-3 h-3 mr-1" />
                          Criado
                        </p>
                        <p className="text-sm font-semibold text-foreground">{formatDate(listing.date_created)}</p>
                      </div>
                    </div>
                    <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                      <p className="text-xs text-blue-600 dark:text-blue-400">
                        <strong>💡 Dica:</strong> Considere adicionar promoções a estes anúncios para aumentar a visibilidade e vendas
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {totalPages > 1 && (
            <div className="bg-card border border-border rounded-xl p-6 mt-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Página {currentPage} de {totalPages}
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(1)}
                    disabled={currentPage === 1}
                    data-testid="first-page-button"
                  >
                    Primeira
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    data-testid="prev-page-button"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <div className="flex items-center space-x-1">
                    {[...Array(Math.min(5, totalPages))].map((_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                          className="min-w-[2.5rem]"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    data-testid="next-page-button"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={currentPage === totalPages}
                    data-testid="last-page-button"
                  >
                    Última
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground">
                  Total: {total} anúncios
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RegularListings;
