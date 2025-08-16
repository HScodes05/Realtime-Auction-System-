import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Bid = sequelize.define('Bid', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0.01
    }
  },
  auctionId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  bidderId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  isWinning: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  bidTime: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  timestamps: true,
  indexes: [
    {
      fields: ['auctionId']
    },
    {
      fields: ['bidderId']
    },
    {
      fields: ['auctionId', 'amount']
    },
    {
      fields: ['bidTime']
    }
  ]
});

export default Bid;