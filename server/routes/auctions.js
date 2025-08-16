import express from 'express';
import { Op } from 'sequelize';
import { Auction, User, Bid } from '../models/index.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import redis from '../config/redis.js';

const router = express.Router();

// Get all auctions (public)
router.get('/', async (req, res) => {
  try {
    const { status, category, page = 1, limit = 12, search } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    
    if (status) {
      whereClause.status = status;
    }
    
    if (category && category !== 'all') {
      whereClause.category = category;
    }
    
    if (search) {
      whereClause[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const auctions = await Auction.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'seller',
          attributes: ['id', 'firstName', 'lastName']
        },
        {
          model: User,
          as: 'winner',
          attributes: ['id', 'firstName', 'lastName']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    // Get current prices from Redis
    for (let auction of auctions.rows) {
      const currentPrice = await redis.get(`auction:${auction.id}:price`);
      if (currentPrice) {
        auction.dataValues.currentPrice = parseFloat(currentPrice);
      }
    }

    res.json({
      auctions: auctions.rows,
      total: auctions.count,
      page: parseInt(page),
      totalPages: Math.ceil(auctions.count / limit)
    });
  } catch (error) {
    console.error('Get auctions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single auction (public)
router.get('/:id', async (req, res) => {
  try {
    const auction = await Auction.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: 'seller',
          attributes: ['id', 'firstName', 'lastName']
        },
        {
          model: User,
          as: 'winner',
          attributes: ['id', 'firstName', 'lastName']
        },
        {
          model: Bid,
          as: 'bids',
          include: [{
            model: User,
            as: 'bidder',
            attributes: ['id', 'firstName', 'lastName']
          }],
          order: [['amount', 'DESC']],
          limit: 10
        }
      ]
    });

    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    // Get current price from Redis
    const currentPrice = await redis.get(`auction:${auction.id}:price`);
    if (currentPrice) {
      auction.dataValues.currentPrice = parseFloat(currentPrice);
    }

    res.json({ auction });
  } catch (error) {
    console.error('Get auction error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create auction
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      title,
      description,
      imageUrl,
      startingPrice,
      bidIncrement,
      startTime,
      duration,
      category,
      condition
    } = req.body;

    if (!title || !description || !startingPrice || !bidIncrement || !startTime || !duration) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const endTime = new Date(new Date(startTime).getTime() + duration * 60 * 60 * 1000);

    const auction = await Auction.create({
      title,
      description,
      imageUrl: imageUrl || 'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg',
      startingPrice: parseFloat(startingPrice),
      bidIncrement: parseFloat(bidIncrement),
      currentPrice: parseFloat(startingPrice),
      startTime: new Date(startTime),
      endTime,
      sellerId: req.user.id,
      category,
      condition
    });

    // Cache initial price in Redis
    await redis.set(`auction:${auction.id}:price`, startingPrice);

    res.status(201).json({
      message: 'Auction created successfully',
      auction: await Auction.findByPk(auction.id, {
        include: [{
          model: User,
          as: 'seller',
          attributes: ['id', 'firstName', 'lastName']
        }]
      })
    });
  } catch (error) {
    console.error('Create auction error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update auction (seller only)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const auction = await Auction.findByPk(req.params.id);
    
    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    if (auction.sellerId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: 'Not authorized to update this auction' });
    }

    if (auction.status !== 'pending') {
      return res.status(400).json({ error: 'Can only update pending auctions' });
    }

    const updatedAuction = await auction.update(req.body);
    
    res.json({
      message: 'Auction updated successfully',
      auction: updatedAuction
    });
  } catch (error) {
    console.error('Update auction error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Seller decision on winning bid
router.post('/:id/decision', authenticateToken, async (req, res) => {
  try {
    const { decision, counterOfferAmount } = req.body;
    const auction = await Auction.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: 'winner',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    if (auction.sellerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (auction.status !== 'ended' || auction.finalDecision !== 'pending') {
      return res.status(400).json({ error: 'Invalid auction state' });
    }

    const updateData = { finalDecision: decision };
    
    if (decision === 'counter_offered' && counterOfferAmount) {
      updateData.counterOfferAmount = parseFloat(counterOfferAmount);
      updateData.counterOfferStatus = 'pending';
    }

    await auction.update(updateData);

    res.json({
      message: `Decision ${decision} recorded successfully`,
      auction
    });
  } catch (error) {
    console.error('Auction decision error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Counter-offer response (winner only)
router.post('/:id/counter-offer-response', authenticateToken, async (req, res) => {
  try {
    const { response } = req.body; // 'accepted' or 'rejected'
    const auction = await Auction.findByPk(req.params.id);

    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }

    if (auction.winnerId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (auction.finalDecision !== 'counter_offered' || auction.counterOfferStatus !== 'pending') {
      return res.status(400).json({ error: 'No pending counter-offer' });
    }

    await auction.update({ counterOfferStatus: response });

    res.json({
      message: `Counter-offer ${response} successfully`,
      auction
    });
  } catch (error) {
    console.error('Counter-offer response error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's auctions
router.get('/user/my-auctions', authenticateToken, async (req, res) => {
  try {
    const auctions = await Auction.findAll({
      where: { sellerId: req.user.id },
      include: [
        {
          model: User,
          as: 'winner',
          attributes: ['id', 'firstName', 'lastName']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ auctions });
  } catch (error) {
    console.error('Get user auctions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin routes
router.get('/admin/all', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const auctions = await Auction.findAll({
      include: [
        {
          model: User,
          as: 'seller',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: User,
          as: 'winner',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ auctions });
  } catch (error) {
    console.error('Admin get auctions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;