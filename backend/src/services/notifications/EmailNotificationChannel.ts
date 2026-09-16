import { INotificationChannel, NotificationPayload, ChannelDeliveryResult } from './NotificationChannel.js';

/**
 * Email Notification Provider Abstraction (SendGrid / Amazon SES / Nodemailer).
 * Ready for future institutional distribution (district magistrates, emergency response battalions).
 */
export class EmailNotificationChannel implements INotificationChannel {
  readonly channelType = 'EMAIL' as const;

  async send(payload: NotificationPayload): Promise<ChannelDeliveryResult> {
    const subject = `[EMERGENCY BULLETIN] ${payload.severity} Flood Warning: ${payload.title}`;
    console.log(
      `[EmailNotificationProvider] [SIMULATED] Transmitting emergency email bulletin: Subject="${subject}", Location="${payload.location || 'Metropolitan Area'}"`
    );

    return {
      channel: 'EMAIL',
      success: true,
      statusMessage: `Simulated Emergency Email bulletin dispatched to registered civil defence & citizen email lists`,
      deliveredCount: 850,
      simulated: true,
      timestamp: new Date().toISOString(),
    };
  }
}
