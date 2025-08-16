import express from 'express';
import { Bid, Auction, User } from '../models/index.js';
import { authenticateToken } from '../middleware/auth.js';
import redis from '../config/redis.js';
import { createBid } from '../services/bidService.js';

const router = express.Router();

// Place a bid
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { auctionId, amount } = req.body;

    if (!auctionId || !amount) {
      return res.status(400).json({ error: 'Auction ID and amount are required' });
    }

    const result = await createBid({
      auctionId,
      bidderId: req.user.id,
      amount: parseFloat(amount)
    });

    if (result.success) {
      res.status(201).json({
        message: 'Bid placed successfully',
        bid: result.bid
      });
    } else {
      res.status(400).json({ error: result.error });
    }
  } catch (error) {
    console.error('Place bid error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get auction bids
router.get('/auction/:auctionId', async (req, res) => {
  try {
    const bids = await Bid.findAll({
      where: { auctionId: req.params.auctionId },
      include: [{
        model: User,
        as: 'bidder',
        attributes: ['id', 'firstName', 'lastName']
      }],
      order: [['amount', 'DESC'], ['createdAt', 'DESC']],
      limit: 20
    });

    res.json({ bids });
  } catch (error) {
    console.error('Get auction bids error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's bids
router.get('/user/my-bids', authenticateToken, async (req, res) => {
  try {
    const bids = await Bid.findAll({
      where: { bidderId: req.user.id },
      include: [{
        model: Auction,
        as: 'auction',
        include: [{
          model: User,
          as: 'seller',
          attributes: ['id', 'firstName', 'lastName']
        }]
      }],
      order: [['createdAt', 'DESC']]
    });

    res.json({ bids });
  } catch (error) {
    console.error('Get user bids error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get highest bid for auction
router.get('/auction/:auctionId/highest', async (req, res) => {
  try {
    const currentPrice = await redis.get(`auction:${req.params.auctionId}:price`);
    const highestBidder = await redis.get(`auction:${req.params.auctionId}:winner`);
    
    let bidder = null;
    if (highestBidder) {
      bidder = await User.findByPk(highestBidder, {
        attributes: ['id', 'firstName', 'lastName']
      });
    }

    res.json({
      currentPrice: currentPrice ? parseFloat(currentPrice) : null,
      highestBidder: bidder
    });
  } catch (error) {
    console.error('Get highest bid error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;