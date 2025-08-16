import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Auction = sequelize.define('Auction', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  imageUrl: {
    type: DataTypes.STRING,
    allowNull: true
  },
  startingPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0.01
    }
  },
  bidIncrement: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0.01
    }
  },
  currentPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  startTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  endTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('pending', 'active', 'ended', 'cancelled'),
    defaultValue: 'pending'
  },
  sellerId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  winnerId: {
    type: DataTypes.UUID,
    allowNull: true
  },
  finalDecision: {
    type: DataTypes.ENUM('pending', 'accepted', 'rejected', 'counter_offered'),
    allowNull: true
  },
  counterOfferAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  counterOfferStatus: {
    type: DataTypes.ENUM('pending', 'accepted', 'rejected'),
    allowNull: true
  },
  totalBids: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  category: {
    type: DataTypes.STRING,
    allowNull: true
  },
  condition: {
    type: DataTypes.ENUM('new', 'like-new', 'good', 'fair', 'poor'),
    allowNull: true
  }
}, {
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      fields: ['sellerId']
    },
    {
      fields: ['status']
    },
    {
      fields: ['startTime', 'endTime']
    }
  ]
});

export default Auction;