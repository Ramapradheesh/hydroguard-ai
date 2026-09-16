export type NotificationSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ChannelType = 'IN_APP' | 'PUSH' | 'SMS' | 'EMAIL';

export interface NotificationPayload {
  alertId: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  location?: string;
  recommendedAction?: string;
  evacuationRecommended?: boolean;
  targetChannels?: ChannelType[];
  zoneId?: string;
  expiresAt?: string | Date | null;
  timestamp?: string | Date;
}

export interface ChannelDeliveryResult {
  channel: ChannelType;
  success: boolean;
  statusMessage: string;
  deliveredCount?: number;
  simulated?: boolean;
  timestamp: string;
}

export interface INotificationChannel {
  readonly channelType: ChannelType;
  send(payload: NotificationPayload): Promise<ChannelDeliveryResult>;
}
