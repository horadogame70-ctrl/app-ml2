import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import Listings from '@/pages/Listings';
import RegularListings from '@/pages/RegularListings';
import Promotions from '@/pages/Promotions';
import NoSales from '@/pages/NoSales';
import Sales from '@/pages/Sales';
import DailyAnalytics from '@/pages/DailyAnalytics';
import MarketAnalysis from '@/pages/MarketAnalysis';
import Settings from '@/pages/Settings';
import '@/App.css';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/listings" element={<Listings />} />
          <Route path="/regular-listings" element={<RegularListings />} />
          <Route path="/promotions" element={<Promotions />} />
          <Route path="/no-sales" element={<NoSales />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/daily-analytics" element={<DailyAnalytics />} />
          <Route path="/market-analysis" element={<MarketAnalysis />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
