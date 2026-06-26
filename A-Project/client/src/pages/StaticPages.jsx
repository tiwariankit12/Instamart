import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Shield, Truck, RefreshCcw, Mail, Send, Award } from 'lucide-react';
import { useToast } from '../components/Toast.jsx';

// ================= ABOUT US =================
export const About = () => (
  <div className="max-w-2xl mx-auto space-y-6">
    <Award className="w-12 h-12 text-emerald-400 mx-auto" />
    <h1 className="text-2xl font-bold text-center text-zinc-900 dark:text-zinc-100">About Vertex</h1>
    <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed text-center">
      Vertex is a premium, developer-centric multi-vendor e-commerce platform designed from the ground up to support modern aesthetic workspace items. Founded with the mission to eliminate cluttered layouts, Vertex delivers a sleek, dark-first premium catalog experience.
    </p>
    <div className="grid grid-cols-2 gap-4 pt-6 text-center">
      <div className="p-4 bg-zinc-900 rounded-xl border border-zinc-800">
        <span className="text-xl font-bold text-emerald-400">100%</span>
        <span className="block text-[10px] uppercase text-zinc-400 mt-1">Verified Sellers</span>
      </div>
      <div className="p-4 bg-zinc-900 rounded-xl border border-zinc-800">
        <span className="text-xl font-bold text-emerald-400">Real-Time</span>
        <span className="block text-[10px] uppercase text-zinc-400 mt-1">Order Tracking</span>
      </div>
    </div>
  </div>
);

// ================= TERMS OF SERVICE =================
export const Terms = () => (
  <div className="max-w-2xl mx-auto space-y-6 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
    <div className="text-center space-y-2">
      <BookOpen className="w-12 h-12 text-emerald-400 mx-auto" />
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Terms of Service</h1>
    </div>
    <p>Welcome to Vertex! By accessing our marketplace portal, you agree to comply with and be bound by the following terms and guidelines.</p>
    <h3 className="font-bold text-zinc-200 uppercase tracking-wide text-xs">1. User Accounts</h3>
    <p>Every customer, vendor, and courier must register using verified credentials. You are responsible for maintaining session passwords securely. Accounts found spreading spam listings will be suspended immediately.</p>
    <h3 className="font-bold text-zinc-200 uppercase tracking-wide text-xs">2. Payment Methods</h3>
    <p>All digital payments are captured via Razorpay. We do not store raw card credentials locally. COD deliveries require cash or UPI settlement immediately upon courier hand-off.</p>
  </div>
);

// ================= PRIVACY POLICY =================
export const Privacy = () => (
  <div className="max-w-2xl mx-auto space-y-6 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
    <div className="text-center space-y-2">
      <Shield className="w-12 h-12 text-emerald-400 mx-auto" />
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Privacy Policy</h1>
    </div>
    <p>Vertex values your security. This statement details how we collect, store, and utilize details regarding your shopping accounts.</p>
    <h3 className="font-bold text-zinc-200 uppercase tracking-wide text-xs">1. Geolocation Tracking</h3>
    <p>Delivery partners stream live GPS data exclusively when fulfilling orders marked "Out for Delivery". Customers can track coordinates until delivery completion. We do not log locations once delivered.</p>
    <h3 className="font-bold text-zinc-200 uppercase tracking-wide text-xs">2. Profile Data</h3>
    <p>Passwords are hashed using bcrypt salt layers. Phone numbers and billing addresses are utilized strictly for shipping and invoice downloads.</p>
  </div>
);

// ================= SHIPPING POLICY =================
export const Shipping = () => (
  <div className="max-w-2xl mx-auto space-y-6 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
    <div className="text-center space-y-2">
      <Truck className="w-12 h-12 text-emerald-400 mx-auto" />
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Shipping Policy</h1>
    </div>
    <p>Vertex manages shipping transparently through nearest courier matching pipelines.</p>
    <h3 className="font-bold text-zinc-200 uppercase tracking-wide text-xs">1. Lead Times</h3>
    <p>Vendors confirm and pack products within 24 hours of payment verification. Driver assignments coordinate immediately upon packing.</p>
    <h3 className="font-bold text-zinc-200 uppercase tracking-wide text-xs">2. Delivery Charges</h3>
    <p>Fulfillment fees are calculated dynamically at checkout based on distance: a base ₹40 fee + ₹10 per kilometer from merchant warehouses to drop destinations.</p>
  </div>
);

// ================= RETURNS & CANCELLATIONS =================
export const Returns = () => (
  <div className="max-w-2xl mx-auto space-y-6 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
    <div className="text-center space-y-2">
      <RefreshCcw className="w-12 h-12 text-emerald-400 mx-auto" />
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Returns & Refunds</h1>
    </div>
    <p>We stand by the quality of our minimal hardware products.</p>
    <h3 className="font-bold text-zinc-200 uppercase tracking-wide text-xs">1. Returns Window</h3>
    <p>Verified purchases qualify for standard returns within 7 days of delivery receipt. Customers must upload reason details and product photos on the order details page.</p>
    <h3 className="font-bold text-zinc-200 uppercase tracking-wide text-xs">2. Mediation</h3>
    <p>Admin mediates refund disputes. Approved returns process refunds to original payment sources, and vendor balances adjust dynamically.</p>
  </div>
);

// ================= CONTACT US =================
export const Contact = () => {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !email || !message) return;

    setIsSending(true);
    setTimeout(() => {
      showToast('Thank you! Your message has been sent to our administrator support queue.');
      setName('');
      setEmail('');
      setMessage('');
      setIsSending(false);
    }, 1500);
  };

  return (
    <div className="max-w-md mx-auto space-y-8">
      <div className="text-center space-y-3">
        <Mail className="w-12 h-12 text-emerald-400 mx-auto animate-pulse" />
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Contact Support</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Send us a message and we will respond within 24 hours.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4">
        <div>
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Full Name</label>
          <input
            type="text"
            required
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-2 px-3 text-xs text-zinc-200 focus:outline-none"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Email Address</label>
          <input
            type="email"
            required
            placeholder="john@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-2 px-3 text-xs text-zinc-200 focus:outline-none"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Message</label>
          <textarea
            required
            placeholder="How can we help your merchant or buyer account?"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-2 px-3 text-xs text-zinc-200 focus:outline-none resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSending}
          className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wide shadow flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSending ? 'Sending...' : 'Send Message'}</span>
        </button>
      </form>
    </div>
  );
};
