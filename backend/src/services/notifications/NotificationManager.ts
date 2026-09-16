import {
  INotificationChannel,
  NotificationPayload,
  ChannelDeliveryResult,
  NotificationSeverity,
} from './NotificationChannel.js';
import { InAppChannel } from './InAppChannel.js';
import { PushNotificationChannel } from './PushNotificationChannel.js';
import { SmsNotificationChannel } from './SmsNotificationChannel.js';
import { EmailNotificationChannel } from './EmailNotificationChannel.js';

export interface DispatchSummary {
  alertId: string;
  severity: NotificationSeverity;
  ruleApplied: string;
  channelsAttempted: string[];
  results: ChannelDeliveryResult[];
  timestamp: string;
}

export class NotificationManager {
  private channels: Map<string, INotificationChannel> = new Map();

  constructor() {
    // Register all supported channels
    this.registerChannel(new InAppChannel());
    this.registerChannel(new PushNotificationChannel());
    this.registerChannel(new SmsNotificationChannel());
    this.registerChannel(new EmailNotificationChannel());
  }

  registerChannel(channel: INotificationChannel) {
    this.channels.set(channel.channelType, channel);
  }

  /**
   * Dispatches alerts to appropriate channels according to Stage 9 rules:
   * - LOW: No emergency alert (logged only)
   * - MEDIUM: Advisory (In-App)
   * - HIGH: Flood warning (In-App + Push)
   * - CRITICAL: Emergency warning (In-App + Push + SMS + Email)
   */
  async dispatch(payload: NotificationPayload): Promise<DispatchSummary> {
    const severity = payload.severity;
    let targetChannelTypes: string[] = [];
    let ruleApplied = '';

    switch (severity) {
      case 'LOW':
        // Rule: "LOW: No emergency alert."
        ruleApplied = 'LOW: No emergency alert. Informational logging only.';
        targetChannelTypes = [];
        console.log(`[NotificationManager] Alert [${payload.alertId}] has LOW severity. Suppressing emergency broadcast.`);
        break;

      case 'MEDIUM':
        // Rule: "MEDIUM: Advisory."
        ruleApplied = 'MEDIUM: Advisory. Dispatched to In-App real-time stream.';
        targetChannelTypes = ['IN_APP'];
        break;

      case 'HIGH':
        // Rule: "HIGH: Flood warning."
        ruleApplied = 'HIGH: Flood warning. Dispatched to In-App and Push notification network.';
        targetChannelTypes = ['IN_APP', 'PUSH'];
        break;

      case 'CRITICAL':
        // Rule: "CRITICAL: Emergency warning."
        ruleApplied = 'CRITICAL: Emergency warning. Multi-channel broadcast (In-App, Push, SMS, Email).';
        targetChannelTypes = ['IN_APP', 'PUSH', 'SMS', 'EMAIL'];
        break;
    }

    // Execute delivery across selected channels
    const results: ChannelDeliveryResult[] = [];
    for (const type of targetChannelTypes) {
      const channel = this.channels.get(type);
      if (channel) {
        try {
          const res = await channel.send(payload);
          results.push(res);
        } catch (err: any) {
          results.push({
            channel: type as any,
            success: false,
            statusMessage: `Channel error: ${err.message}`,
            timestamp: new Date().toISOString(),
          });
        }
      }
    }

    return {
      alertId: payload.alertId,
      severity,
      ruleApplied,
      channelsAttempted: targetChannelTypes,
      results,
      timestamp: new Date().toISOString(),
    };
  }
}

export const notificationManager = new NotificationManager();
