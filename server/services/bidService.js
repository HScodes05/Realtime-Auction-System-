import { Bid, Auction, User } from '../models/index.js';
import redis from '../config/redis.js';
import { createNotification } from './notificationService.js';
import { io } from '../index.js';

export async function createBid({ auctionId, bidderId, amount }) {
  try {
    // Get auction details
    const auction = await Auction.findByPk(auctionId, {
      include: [{
        model: User,
        as: 'seller',
        attributes: ['id', 'firstName', 'lastName']
      }]
    });

    if (!auction) {
      return { success: false, error: 'Auction not found' };
    }

    // Check if auction is active
    const now = new Date();
    if (now < auction.startTime || now > auction.endTime) {
      return { success: false, error: 'Auction is not currently active' };
    }

    if (auction.status !== 'active') {
      return { success: false, error: 'Auction is not active' };
    }

    // Check if bidder is not the seller
    if (auction.sellerId === bidderId) {
      return { success: false, error: 'Sellers cannot bid on their own auctions' };
    }

    // Get current highest bid from Redis
    const currentPriceStr = await redis.get(`auction:${auctionId}:price`);
    const currentPrice = currentPriceStr ? parseFloat(currentPriceStr) : auction.startingPrice;

    // Validate bid amount
    if (amount <= currentPrice) {
      return { 
        success: false, 
        error: `Bid must be higher than current price of $${currentPrice}` 
      };
    }

    const minimumBid = currentPrice + parseFloat(auction.bidIncrement);
    if (amount < minimumBid) {
      return { 
        success: false, 
        error: `Minimum bid is $${minimumBid}` 
      };
    }

    // Create bid in database
    const bid = await Bid.create({
      auctionId,
      bidderId,
      amount
    });

    // Update auction bid count
    await auction.increment('totalBids');

    // Update current price and winner in Redis
    await redis.multi()
      .set(`auction:${auctionId}:price`, amount.toString())
      .set(`auction:${auctionId}:winner`, bidderId)
      .exec();

    // Get bidder info
    const bidder = await User.findByPk(bidderId, {
      attributes: ['id', 'firstName', 'lastName']
    });

    // Get previous winner to notify them they've been outbid
    const previousWinner = await redis.get(`auction:${auctionId}:previous_winner`);
    
    if (previousWinner && previousWinner !== bidderId) {
      // Notify previous highest bidder they've been outbid
      await createNotification({
        userId: previousWinner,
        title: 'You\'ve been outbid!',
        message: `Your bid on "${auction.title}" has been outbid. New highest bid: $${amount}`,
        type: 'outbid',
        auctionId,
        metadata: { newBid: amount }
      });

      // Send real-time notification to outbid user
      io.to(`user_${previousWinner}`).emit('notification', {
        type: 'outbid',
        title: 'You\'ve been outbid!',
        message: `Your bid on "${auction.title}" has been outbid.`,
        auctionId,
        amount
      });
    }

    // Set current winner as previous winner for next bid
    await redis.set(`auction:${auctionId}:previous_winner`, bidderId);

    // Notify seller of new bid
    await createNotification({
      userId: auction.sellerId,
      title: 'New bid received!',
      message: `${bidder.firstName} ${bidder.lastName} placed a bid of $${amount} on "${auction.title}"`,
      type: 'bid',
      auctionId,
      metadata: { bidAmount: amount, bidder: bidder.firstName + ' ' + bidder.lastName }
    });

    // Broadcast bid update to all users in auction room
    io.to(`auction_${auctionId}`).emit('bid_update', {
      auctionId,
      currentPrice: amount,
      bidder: {
        id: bidder.id,
        firstName: bidder.firstName,
        lastName: bidder.lastName
      },
      totalBids: auction.totalBids + 1,
      timestamp: new Date()
    });

    // Send real-time notification to seller
    io.to(`user_${auction.sellerId}`).emit('notification', {
      type: 'bid',
      title: 'New bid received!',
      message: `New bid of $${amount} on "${auction.title}"`,
      auctionId,
      amount
    });

    return { 
      success: true, 
      bid: {
        ...bid.toJSON(),
        bidder
      }
    };
  } catch (error) {
    console.error('Create bid error:', error);
    return { success: false, error: 'Failed to place bid' };
  }
}