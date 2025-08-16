import { Op } from 'sequelize';
import { Auction, User, Bid } from '../models/index.js';
import redis from '../config/redis.js';
import { createNotification } from './notificationService.js';
import { io } from '../index.js';

let schedulerInterval;

export function scheduleAuctionTasks() {
  // Run every minute
  schedulerInterval = setInterval(async () => {
    await checkAuctionStates();
  }, 60000);

  console.log('Auction scheduler initialized');
}

export function stopScheduler() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
}

async function checkAuctionStates() {
  try {
    const now = new Date();

    // Check for auctions that should start
    const pendingAuctions = await Auction.findAll({
      where: {
        status: 'pending',
        startTime: { [Op.lte]: now }
      }
    });

    for (const auction of pendingAuctions) {
      await startAuction(auction);
    }

    // Check for auctions that should end
    const activeAuctions = await Auction.findAll({
      where: {
        status: 'active',
        endTime: { [Op.lte]: now }
      }
    });

    for (const auction of activeAuctions) {
      await endAuction(auction);
    }
  } catch (error) {
    console.error('Scheduler error:', error);
  }
}

async function startAuction(auction) {
  try {
    await auction.update({ status: 'active' });

    // Initialize price in Redis if not already set
    const currentPrice = await redis.get(`auction:${auction.id}:price`);
    if (!currentPrice) {
      await redis.set(`auction:${auction.id}:price`, auction.startingPrice.toString());
    }

    // Notify seller
    await createNotification({
      userId: auction.sellerId,
      title: 'Auction Started',
      message: `Your auction "${auction.title}" is now live and accepting bids!`,
      type: 'auction_start',
      auctionId: auction.id
    });

    // Broadcast auction start
    io.emit('auction_started', {
      auctionId: auction.id,
      title: auction.title,
      startingPrice: auction.startingPrice
    });

    console.log(`Auction ${auction.id} started: ${auction.title}`);
  } catch (error) {
    console.error('Start auction error:', error);
  }
}

async function endAuction(auction) {
  try {
    await auction.update({ status: 'ended' });

    // Get highest bid from Redis
    const winnerId = await redis.get(`auction:${auction.id}:winner`);
    const finalPrice = await redis.get(`auction:${auction.id}:price`);

    if (winnerId && finalPrice) {
      // Update auction with winner
      await auction.update({
        winnerId,
        currentPrice: parseFloat(finalPrice),
        finalDecision: 'pending'
      });

      // Get winner details
      const winner = await User.findByPk(winnerId, {
        attributes: ['id', 'firstName', 'lastName', 'email']
      });

      // Notify winner
      await createNotification({
        userId: winnerId,
        title: 'Auction Won!',
        message: `Congratulations! You won the auction for "${auction.title}" with a bid of $${finalPrice}. Awaiting seller's decision.`,
        type: 'win',
        auctionId: auction.id,
        metadata: { finalPrice: parseFloat(finalPrice) }
      });

      // Notify seller
      await createNotification({
        userId: auction.sellerId,
        title: 'Auction Ended',
        message: `Your auction "${auction.title}" has ended. Highest bid: $${finalPrice} by ${winner.firstName} ${winner.lastName}. Please make your decision.`,
        type: 'auction_end',
        auctionId: auction.id,
        metadata: { 
          finalPrice: parseFloat(finalPrice),
          winner: `${winner.firstName} ${winner.lastName}`
        }
      });

      // Real-time notifications
      io.to(`user_${winnerId}`).emit('notification', {
        type: 'win',
        title: 'Auction Won!',
        message: `You won "${auction.title}" with $${finalPrice}!`,
        auctionId: auction.id
      });

      io.to(`user_${auction.sellerId}`).emit('notification', {
        type: 'auction_end',
        title: 'Auction Ended',
        message: `"${auction.title}" ended with highest bid: $${finalPrice}`,
        auctionId: auction.id
      });

      console.log(`Auction ${auction.id} ended with winner: ${winnerId}, price: $${finalPrice}`);
    } else {
      // No bids received
      await createNotification({
        userId: auction.sellerId,
        title: 'Auction Ended',
        message: `Your auction "${auction.title}" has ended with no bids received.`,
        type: 'auction_end',
        auctionId: auction.id
      });

      io.to(`user_${auction.sellerId}`).emit('notification', {
        type: 'auction_end',
        title: 'Auction Ended',
        message: `"${auction.title}" ended with no bids`,
        auctionId: auction.id
      });

      console.log(`Auction ${auction.id} ended with no bids`);
    }

    // Broadcast auction end to all participants
    io.to(`auction_${auction.id}`).emit('auction_ended', {
      auctionId: auction.id,
      title: auction.title,
      finalPrice: finalPrice ? parseFloat(finalPrice) : null,
      winnerId
    });

    // Clean up Redis data after some time
    setTimeout(async () => {
      await redis.del(
        `auction:${auction.id}:price`,
        `auction:${auction.id}:winner`,
        `auction:${auction.id}:previous_winner`
      );
    }, 24 * 60 * 60 * 1000); // Clean up after 24 hours

  } catch (error) {
    console.error('End auction error:', error);
  }
}