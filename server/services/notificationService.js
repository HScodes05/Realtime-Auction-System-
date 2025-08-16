import { Notification } from '../models/index.js';

export async function createNotification({
  userId,
  title,
  message,
  type,
  auctionId = null,
  metadata = null
}) {
  try {
    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      auctionId,
      metadata
    });

    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    throw error;
  }
}

export async function markNotificationAsRead(notificationId, userId) {
  try {
    const notification = await Notification.findOne({
      where: { id: notificationId, userId }
    });

    if (!notification) {
      throw new Error('Notification not found');
    }

    await notification.update({ isRead: true });
    return notification;
  } catch (error) {
    console.error('Mark notification read error:', error);
    throw error;
  }
}