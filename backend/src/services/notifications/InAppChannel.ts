import { INotificationChannel, NotificationPayload, ChannelDeliveryResult } from './NotificationChannel.js';
import { notificationService } from '../notificationService.js';

export class InAppChannel implements INotificationChannel {
  readonly channelType = 'IN_APP' as const;

  async send(payload: NotificationPayload): Promise<ChannelDeliveryResult> {
    try {
      // Broadcast via existing Socket.io WebSocket network
      notificationService.broadcast('alert:broadcast', {
        id: payload.alertId,
        title: payload.title,
        message: payload.message,
        severity: payload.severity,
        location: payload.location,
        recommendedAction: payload.recommendedAction,
        evacuationRecommended: payload.evacuationRecommended,
        zoneId: payload.zoneId,
        expiresAt: payload.expiresAt,
        createdAt: payload.timestamp || new Date().toISOString(),
      });

      return {
        channel: 'IN_APP',
        success: true,
        statusMessage: `Dispatched to in-app WebSocket network for alert [${payload.alertId}]`,
        simulated: false,
        timestamp: new Date().toISOString(),
      };
    } catch (err: any) {
      return {
        channel: 'IN_APP',
        success: false,
        statusMessage: `In-app dispatch failed: ${err.message}`,
        simulated: false,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
