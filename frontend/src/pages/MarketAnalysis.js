import React, { useState } from 'react';
import axios from 'axios';
import { Search, TrendingUp, TrendingDown, Minus, ExternalLink, Loader } from 'lucide-react';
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
      toast.error('Please enter an item ID');
      return;
    }

    try {
      setLoading(true);
      const response = await axios.get(`${API}/market-analysis/${itemId.trim()}`);
      setAnalysis(response.data);
      toast.success('Analysis complete!');
    } catch (error) {
      console.error('Error analyzing market:', error);
      toast.error('Failed to analyze market. Check item ID.');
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

  const getPriceIcon = (position) => {
    if (position === 'above_market') return TrendingUp;
    if (position === 'below_market') return TrendingDown;
    return Minus;
  };

  const getPriceColor = (position) => {
    if (position === 'above_market') return 'text-red-500';
    if (position === 'below_market') return 'text-blue-500';
    return 'text-green-500';
  };

  const getPriceBgColor = (position) => {
    if (position === 'above_market') return 'bg-red-500/10 border-red-500/20';
    if (position === 'below_market') return 'bg-blue-500/10 border-blue-500/20';
    return 'bg-green-500/10 border-green-500/20';
  };

  return (
    <div data-testid="market-analysis-page">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-foreground mb-2">Market Price Analysis</h1>
        <p className="text-muted-foreground">Compare your prices with competitors and get pricing recommendations</p>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Analyze Product</h2>
        <div className="flex space-x-2">
          <Input
            placeholder="Enter Item ID (e.g., MLB123456789)"
            value={itemId}
            onChange={(e) => setItemId(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
            className="flex-1"
            data-testid="item-id-input"
          />
          <Button onClick={handleAnalyze} disabled={loading} data-testid="analyze-button">
            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span className="ml-2">Analyze</span>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Tip: You can find the Item ID in your listings page or in the URL of your MercadoLibre listing
        </p>
      </div>

      {analysis && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-xl font-bold text-foreground mb-4">Your Product</h2>
            <h3 className="text-lg font-semibold text-foreground mb-2">{analysis.item.title}</h3>
            <p className="text-sm text-muted-foreground mb-4">ID: {analysis.item.id}</p>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-bold text-foreground">
                {formatCurrency(analysis.item.price, analysis.item.currency_id)}
              </span>
              <span className="text-sm text-muted-foreground">Your Price</span>
            </div>
          </div>

          <div className={`border rounded-xl p-6 ${getPriceBgColor(analysis.market_analysis.price_position)}`}>
            <div className="flex items-center space-x-3 mb-4">
              {React.createElement(getPriceIcon(analysis.market_analysis.price_position), {
                className: `w-8 h-8 ${getPriceColor(analysis.market_analysis.price_position)}`
              })}
              <div>
                <h2 className="text-xl font-bold text-foreground">Price Position</h2>
                <p className="text-sm text-muted-foreground capitalize">
                  {analysis.market_analysis.price_position.replace('_', ' ')}
                </p>
              </div>
            </div>
            <p className="text-foreground font-medium">{analysis.market_analysis.recommendation}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-card border border-border rounded-xl p-6">
              <p className="text-sm text-muted-foreground mb-2">Market Average</p>
              <p className="text-2xl font-bold text-foreground">
                {formatCurrency(analysis.market_analysis.average_price, analysis.item.currency_id)}
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <p className="text-sm text-muted-foreground mb-2">Lowest Price</p>
              <p className="text-2xl font-bold text-green-500">
                {formatCurrency(analysis.market_analysis.min_price, analysis.item.currency_id)}
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <p className="text-sm text-muted-foreground mb-2">Highest Price</p>
              <p className="text-2xl font-bold text-red-500">
                {formatCurrency(analysis.market_analysis.max_price, analysis.item.currency_id)}
              </p>
            </div>
          </div>

          {analysis.competitors && analysis.competitors.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">
                Similar Products ({analysis.market_analysis.competitors_found} found)
              </h2>
              <div className="space-y-4">
                {analysis.competitors.map((competitor, index) => (
                  <div
                    key={competitor.id}
                    className="flex items-start space-x-4 p-4 bg-secondary rounded-lg hover:bg-accent transition-colors"
                    data-testid={`competitor-${index}`}
                  >
                    <img
                      src={competitor.thumbnail || 'https://via.placeholder.com/80'}
                      alt={competitor.title}
                      className="w-20 h-20 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground mb-1 line-clamp-2">{competitor.title}</h3>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <span className="text-lg font-bold text-foreground">
                            {formatCurrency(competitor.price, competitor.currency_id)}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {competitor.sold_quantity} sold
                          </span>
                          <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                            {competitor.condition}
                          </span>
                        </div>
                        <a
                          href={competitor.permalink}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="ghost" size="sm">
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!analysis && !loading && (
        <div className="text-center py-16 bg-card border border-border rounded-xl">
          <Search className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">Enter an Item ID to Start</h3>
          <p className="text-muted-foreground">
            Analyze your product's price position and get recommendations
          </p>
        </div>
      )}
    </div>
  );
};

export default MarketAnalysis;
