import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

const FAQ = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIndex, setExpandedIndex] = useState(null);

  const faqData = [
    {
      q: 'How does the multi-vendor cart split orders?',
      a: 'When you add items from different sellers to your cart and checkout, our system automatically groups items by their respective vendor. Individual sub-orders are generated for each vendor sharing a common Parent Order ID. Shipping rates are calculated per vendor based on warehouse distance, and status timelines up to packing are updated independently by each seller.',
    },
    {
      q: 'What is the platform commission structure for merchants?',
      a: 'We operate on a transparent 10% flat commission rate deducted from the product subtotal on all successful deliveries. This fee goes directly toward managing delivery partner payouts, Leaflet mapping GPS servers, and customer support. Settlements are updated in real-time on your store payout ledger upon order completion.',
    },
    {
      q: 'How do delivery partners receive assignments?',
      a: 'When a vendor packages a sub-order and marks it "Packed", the order enters our proximity assignment pool. The backend calculates distances to all online, idle couriers and assigns the closest partner. The courier receives a real-time request (via Socket.io) with a 60-second window to accept or decline the job.',
    },
    {
      q: 'Are payments secure? What about test credentials?',
      a: 'Yes, we secure checkout flows using Razorpay integrations. During local developer testing, the checkout functions in Test Mode. You can complete orders using standard Razorpay Test Cards or via Cash on Delivery. Live KYC credentials are required only when launching to production.',
    },
    {
      q: 'How does live map coordinates tracking function?',
      a: 'When a delivery courier marks an order "Out for Delivery", their portal starts reading browser Geolocation GPS coordinates and streams them via WebSockets (Socket.io) to the server. The customer order detail page listens to this stream and overlays a live moving bike marker on a Leaflet/OpenStreetMap container.',
    },
  ];

  const filteredFaq = faqData.filter(
    (item) =>
      item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.a.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <HelpCircle className="w-12 h-12 text-emerald-400 mx-auto" />
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Frequently Asked Questions</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Search for help about vendor setups, order tracking, and payouts.</p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-3.5" />
        <input
          type="text"
          placeholder="Search questions or keywords..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-emerald-500 text-zinc-200"
        />
      </div>

      {/* Accordion List */}
      <div className="space-y-4">
        {filteredFaq.length === 0 ? (
          <p className="text-center text-sm text-zinc-500 py-10">No questions found matching your search.</p>
        ) : (
          filteredFaq.map((item, idx) => {
            const isExpanded = expandedIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl overflow-hidden transition-all"
              >
                <button
                  onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                  className="w-full p-5 flex items-center justify-between text-left focus:outline-none"
                >
                  <span className="font-bold text-sm text-zinc-800 dark:text-zinc-200 pr-4">{item.q}</span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                  )}
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-5 pt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400 border-t border-zinc-50 dark:border-zinc-800/40">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default FAQ;
