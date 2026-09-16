import { INotificationChannel, NotificationPayload, ChannelDeliveryResult } from './NotificationChannel.js';

/**
 * SMS Notification Provider Abstraction (Twilio / MSG91 / CDAC National Disaster Gateway).
 * Ready for future production integration without requiring third-party API credentials for SIH demo.
 */
export class SmsNotificationChannel implements INotificationChannel {
  readonly channelType = 'SMS' as const;

  async send(payload: NotificationPayload): Promise<ChannelDeliveryResult> {
    // Only dispatched for HIGH and CRITICAL alerts
    const formattedSms = `[HYDROGUARD ALERT - ${payload.severity}] ${payload.title}: ${payload.message}. Action: ${payload.recommendedAction || 'Seek higher ground'}. Dial 1070 for help.`;

    console.log(`[SmsNotificationProvider] [SIMULATED] Transmitting SMS broadcast: "${formattedSms}"`);

    return {
      channel: 'SMS',
      success: true,
      statusMessage: `Simulated SMS emergency broadcast dispatched to regional cellular towers`,
      deliveredCount: payload.severity === 'CRITICAL' ? 12800 : 3400,
      simulated: true,
      timestamp: new Date().toISOString(),
    };
  }
}
