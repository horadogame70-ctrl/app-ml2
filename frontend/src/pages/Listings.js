import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Search, Filter, ArrowUpDown, ExternalLink, Calendar, RefreshCw, Download, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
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

const Listings = () => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [statusFilter, setStatusFilter] = useState('active');
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const itemsPerPage = 50;

  useEffect(() => {
    fetchListings();
  }, [sortBy, statusFilter, currentPage]);

  const fetchListings = async () => {
    try {
      setLoading(true);
      const offset = (currentPage - 1) * itemsPerPage;
      const params = {
        status: statusFilter,
        sort_by: sortBy,
        limit: itemsPerPage,
        offset: offset
      };
      if (searchQuery) {
        params.search = searchQuery;
      }
      const response = await axios.get(`${API}/listings`, { params });
      setListings(response.data.listings || []);
      setTotal(response.data.total || 0);
    } catch (error) {
      console.error('Error fetching listings:', error);
      toast.error('Erro ao carregar anúncios');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchListings();
    setRefreshing(false);
    toast.success('Anúncios atualizados!');
  };

  const totalPages = Math.ceil(total / itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchListings();
  };

  const exportToCSV = () => {
    const headers = ['ID', 'Title', 'Price', 'Currency', 'Available', 'Sold', 'Status', 'Created'];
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
    a.download = `mercadolibre_listings_${new Date().toISOString().split('T')[0]}.csv`;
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
    <div data-testid="listings-page">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-foreground mb-2">Todos os Anúncios</h1>
        <p className="text-muted-foreground">Gerencie e monitore todos os seus anúncios de produtos</p>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">Filtros e Busca</h2>
          <div className="flex space-x-2">
            <Button 
              onClick={exportToCSV} 
              variant="outline" 
              size="sm"
              disabled={listings.length === 0}
              data-testid="export-csv-button"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar CSV
            </Button>
            <Button 
              onClick={handleRefresh} 
              variant="outline" 
              size="sm"
              disabled={refreshing}
              data-testid="refresh-button"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <div className="flex space-x-2">
              <Input
                placeholder="Buscar anúncios..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="flex-1"
                data-testid="search-input"
              />
              <Button onClick={handleSearch} data-testid="search-button">
                <Search className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}>
            <SelectTrigger data-testid="status-filter">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Ativo</SelectItem>
              <SelectItem value="paused">Pausado</SelectItem>
              <SelectItem value="closed">Encerrado</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={(val) => { setSortBy(val); setCurrentPage(1); }}>
            <SelectTrigger data-testid="sort-select">
              <ArrowUpDown className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Ordenar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date_desc">Mais Recentes</SelectItem>
              <SelectItem value="date_asc">Mais Antigos</SelectItem>
              <SelectItem value="price_desc">Preço: Maior para Menor</SelectItem>
              <SelectItem value="price_asc">Preço: Menor para Maior</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between mt-4">
          <div className="text-sm text-muted-foreground">
            Mostrando <span className="font-semibold text-foreground">{((currentPage - 1) * itemsPerPage) + 1}-{Math.min(currentPage * itemsPerPage, total)}</span> de{' '}
            <span className="font-semibold text-foreground">{total}</span> anúncios (Página {currentPage} de {totalPages})
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64" data-testid="loading-spinner">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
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
              data-testid={`listing-${listing.id}`}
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
                          <AlertTriangle className="w-3 h-3 text-yellow-500" data-testid={`low-stock-${listing.id}`} />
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
                        {listing.status}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1 flex items-center">
                        <Calendar className="w-3 h-3 mr-1" />
                        Criado em
                      </p>
                      <p className="text-sm font-semibold text-foreground">{formatDate(listing.date_created)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {!loading && listings.length === 0 && (
        <div className="text-center py-16" data-testid="no-listings-message">
          <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Nenhum anúncio encontrado</h3>
          <p className="text-muted-foreground">Tente ajustar sua busca ou filtros</p>
        </div>
      )}

      {!loading && listings.length > 0 && (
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
                Last
              </Button>
            </div>
            <div className="text-sm text-muted-foreground">
              Total: {total} listings
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Listings;