export function handleAuctionEvents(socket, io) {
  socket.on('auction_decision', async (data) => {
    try {
      const { auctionId, decision, counterOfferAmount } = data;
      const { Auction } = await import('../models/index.js');
      const { createNotification } = await import('../services/notificationService.js');
      
      const auction = await Auction.findByPk(auctionId);
      
      if (!auction || auction.sellerId !== socket.userId) {
        socket.emit('decision_error', { error: 'Unauthorized or auction not found' });
        return;
      }

      const updateData = { finalDecision: decision };
      
      if (decision === 'counter_offered' && counterOfferAmount) {
        updateData.counterOfferAmount = parseFloat(counterOfferAmount);
        updateData.counterOfferStatus = 'pending';
      }

      await auction.update(updateData);

      // Notify winner
      if (auction.winnerId) {
        let message = '';
        let type = 'decision';
        
        switch (decision) {
          case 'accepted':
            message = `Your bid of $${auction.currentPrice} for "${auction.title}" has been accepted!`;
            type = 'win';
            break;
          case 'rejected':
            message = `Your bid of $${auction.currentPrice} for "${auction.title}" has been rejected.`;
            type = 'lose';
            break;
          case 'counter_offered':
            message = `Seller made a counter-offer of $${counterOfferAmount} for "${auction.title}". Please respond.`;
            type = 'counter_offer';
            break;
        }

        await createNotification({
          userId: auction.winnerId,
          title: 'Seller Decision',
          message,
          type,
          auctionId,
          metadata: { decision, counterOfferAmount }
        });

        io.to(`user_${auction.winnerId}`).emit('seller_decision', {
          auctionId,
          decision,
          counterOfferAmount,
          message
        });
      }

      socket.emit('decision_success', { 
        message: `Decision ${decision} recorded successfully` 
      });

    } catch (error) {
      console.error('Auction decision error:', error);
      socket.emit('decision_error', { error: 'Failed to record decision' });
    }
  });

  socket.on('counter_offer_response', async (data) => {
    try {
      const { auctionId, response } = data;
      const { Auction } = await import('../models/index.js');
      const { createNotification } = await import('../services/notificationService.js');
      
      const auction = await Auction.findByPk(auctionId);
      
      if (!auction || auction.winnerId !== socket.userId) {
        socket.emit('response_error', { error: 'Unauthorized or auction not found' });
        return;
      }

      await auction.update({ counterOfferStatus: response });

      // Notify seller
      const message = response === 'accepted' 
        ? `Counter-offer of $${auction.counterOfferAmount} for "${auction.title}" has been accepted!`
        : `Counter-offer of $${auction.counterOfferAmount} for "${auction.title}" has been rejected.`;

      await createNotification({
        userId: auction.sellerId,
        title: 'Counter-offer Response',
        message,
        type: 'decision',
        auctionId,
        metadata: { response }
      });

      io.to(`user_${auction.sellerId}`).emit('counter_offer_response', {
        auctionId,
        response,
        message
      });

      socket.emit('response_success', { 
        message: `Counter-offer ${response} successfully` 
      });

    } catch (error) {
      console.error('Counter-offer response error:', error);
      socket.emit('response_error', { error: 'Failed to respond to counter-offer' });
    }
  });
}