import { sequelize } from '../config/database.js';
import User from './User.js';
import Auction from './Auction.js';
import Bid from './Bid.js';
import Notification from './Notification.js';

// Define associations
User.hasMany(Auction, { 
  foreignKey: 'sellerId', 
  as: 'auctions' 
});

Auction.belongsTo(User, { 
  foreignKey: 'sellerId', 
  as: 'seller' 
});

User.hasMany(Bid, { 
  foreignKey: 'bidderId', 
  as: 'bids' 
});

Bid.belongsTo(User, { 
  foreignKey: 'bidderId', 
  as: 'bidder' 
});

Auction.hasMany(Bid, { 
  foreignKey: 'auctionId', 
  as: 'bids' 
});

Bid.belongsTo(Auction, { 
  foreignKey: 'auctionId', 
  as: 'auction' 
});

User.hasMany(Notification, { 
  foreignKey: 'userId', 
  as: 'notifications' 
});

Notification.belongsTo(User, { 
  foreignKey: 'userId', 
  as: 'user' 
});

Auction.hasMany(Notification, { 
  foreignKey: 'auctionId', 
  as: 'notifications' 
});

Notification.belongsTo(Auction, { 
  foreignKey: 'auctionId', 
  as: 'auction' 
});

// Winner relationship
Auction.belongsTo(User, { 
  foreignKey: 'winnerId', 
  as: 'winner' 
});

export {
  sequelize,
  User,
  Auction,
  Bid,
  Notification
};