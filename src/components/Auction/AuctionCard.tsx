
import { Link } from 'react-router-dom';
import { Clock, User, Gavel } from 'lucide-react';
import CountdownTimer from '../UI/CountdownTimer';

interface AuctionCardProps {
  auction: {
    id: string;
    title: string;
    description: string;
    imageUrl: string;
    currentPrice: number;
    endTime: string;
    status: string;
    seller: {
      firstName: string;
      lastName: string;
    };
  };
}

export default function AuctionCard({ auction }: AuctionCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'ended':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const isActive = auction.status === 'active' && new Date(auction.endTime) > new Date();

  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="relative">
        <img
          src={auction.imageUrl}
          alt={auction.title}
          className="w-full h-48 object-cover"
        />
        <div className="absolute top-4 right-4">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(auction.status)}`}>
            {auction.status.charAt(0).toUpperCase() + auction.status.slice(1)}
          </span>
        </div>
      </div>
      
      <div className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {auction.title}
        </h3>
        
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
          {auction.description}
        </p>
        
        <div className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
          <User className="h-4 w-4" />
          <span>{auction.seller.firstName} {auction.seller.lastName}</span>
        </div>
        
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-gray-500">Current Bid</p>
            <p className="text-xl font-bold text-indigo-600">
              ${auction.currentPrice.toLocaleString()}
            </p>
          </div>
          <div className="text-right">
            {isActive ? (
              <CountdownTimer endTime={auction.endTime} className="text-sm" />
            ) : (
              <div className="flex items-center space-x-1 text-gray-500 text-sm">
                <Clock className="h-4 w-4" />
                <span>Ended</span>
              </div>
            )}
          </div>
        </div>
        
        <Link
          to={`/auction/${auction.id}`}
          className="w-full bg-indigo-600 text-white py-3 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center space-x-2"
        >
          <Gavel className="h-5 w-5" />
          <span>{isActive ? 'View & Bid' : 'View Details'}</span>
        </Link>
      </div>
    </div>
  );
}