import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Search, Filter, ArrowUpDown, ExternalLink, Calendar } from 'lucide-react';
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

  useEffect(() => {
    fetchListings();
  }, [sortBy, statusFilter]);

  const fetchListings = async () => {
    try {
      setLoading(true);
      const params = {
        status: statusFilter,
        sort_by: sortBy,
        limit: 50
      };
      if (searchQuery) {
        params.search = searchQuery;
      }
      const response = await axios.get(`${API}/listings`, { params });
      setListings(response.data.listings || []);
      setTotal(response.data.total || 0);
    } catch (error) {
      console.error('Error fetching listings:', error);
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchListings();
  };

  const formatCurrency = (value, currency = 'BRL') => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency
    }).format(value);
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
        <h1 className="text-4xl font-bold text-foreground mb-2">All Listings</h1>
        <p className="text-muted-foreground">Manage and monitor all your product listings</p>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <div className="flex space-x-2">
              <Input
                placeholder="Search listings..."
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
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger data-testid="status-filter">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger data-testid="sort-select">
              <ArrowUpDown className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date_desc">Newest First</SelectItem>
              <SelectItem value="date_asc">Oldest First</SelectItem>
              <SelectItem value="price_desc">Price: High to Low</SelectItem>
              <SelectItem value="price_asc">Price: Low to High</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="mt-4 text-sm text-muted-foreground">
          Showing <span className="font-semibold text-foreground">{listings.length}</span> of{' '}
          <span className="font-semibold text-foreground">{total}</span> listings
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
                      <p className="text-xs text-muted-foreground mb-1">Price</p>
                      <p className="text-sm font-semibold text-foreground">
                        {formatCurrency(listing.price, listing.currency_id)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Available</p>
                      <p className="text-sm font-semibold text-foreground">{listing.available_quantity}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Sold</p>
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
                        Created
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
          <h3 className="text-xl font-semibold text-foreground mb-2">No listings found</h3>
          <p className="text-muted-foreground">Try adjusting your search or filter criteria</p>
        </div>
      )}
    </div>
  );
};

export default Listings;