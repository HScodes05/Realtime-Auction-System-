import { createBid } from '../services/bidService.js';

export function handleBidding(socket, io) {
  socket.on('place_bid', async (data) => {
    try {
      const { auctionId, amount } = data;
      
      if (!auctionId || !amount) {
        socket.emit('bid_error', { error: 'Invalid bid data' });
        return;
      }

      const result = await createBid({
        auctionId,
        bidderId: socket.userId,
        amount: parseFloat(amount)
      });

      if (result.success) {
        socket.emit('bid_success', {
          message: 'Bid placed successfully',
          bid: result.bid
        });
      } else {
        socket.emit('bid_error', { error: result.error });
      }
    } catch (error) {
      console.error('Socket bid error:', error);
      socket.emit('bid_error', { error: 'Failed to place bid' });
    }
  });

  socket.on('get_current_price', async (auctionId) => {
    try {
      const redis = (await import('../config/redis.js')).default;
      const currentPrice = await redis.get(`auction:${auctionId}:price`);
      const winnerId = await redis.get(`auction:${auctionId}:winner`);
      
      socket.emit('current_price', {
        auctionId,
        currentPrice: currentPrice ? parseFloat(currentPrice) : null,
        winnerId
      });
    } catch (error) {
      console.error('Get current price error:', error);
      socket.emit('price_error', { error: 'Failed to get current price' });
    }
  });
}