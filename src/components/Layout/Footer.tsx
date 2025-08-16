import React from 'react';
import { Gavel, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <Gavel className="h-8 w-8 text-indigo-400" />
              <span className="text-2xl font-bold">AuctionHub</span>
            </div>
            <p className="text-gray-400 mb-6 max-w-md">
              The premier destination for online auctions. Buy and sell unique items with confidence in our secure, real-time bidding platform.
            </p>
            <div className="flex space-x-4">
              <div className="flex items-center space-x-2 text-gray-400">
                <Mail className="h-4 w-4" />
                <span>support@auctionhub.com</span>
              </div>
            </div>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/" className="hover:text-white transition-colors">Home</a></li>
              <li><a href="/auctions" className="hover:text-white transition-colors">Browse Auctions</a></li>
              <li><a href="/create-auction" className="hover:text-white transition-colors">Sell Item</a></li>
              <li><a href="/help" className="hover:text-white transition-colors">Help Center</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Categories</h3>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/auctions?category=art" className="hover:text-white transition-colors">Art & Collectibles</a></li>
              <li><a href="/auctions?category=electronics" className="hover:text-white transition-colors">Electronics</a></li>
              <li><a href="/auctions?category=jewelry" className="hover:text-white transition-colors">Jewelry & Watches</a></li>
              <li><a href="/auctions?category=antiques" className="hover:text-white transition-colors">Antiques</a></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
          <p>&copy; 2024 AuctionHub. All rights reserved. Built with ❤️ for the assignment.</p>
        </div>
      </div>
    </footer>
  );
}