import { Capacitor, registerPlugin } from '@capacitor/core';
import { TelecomPermissionStatus } from '../domain/models';

export interface CallShieldNativePluginInterface {
  getPermissionStatus(): Promise<Partial<TelecomPermissionStatus>>;
  requestCallScreeningRole(): Promise<{ granted: boolean }>;
  requestOverlayPermission(): Promise<{ granted: boolean }>;
  requestNotificationsPermission(): Promise<{ granted: boolean }>;
  syncBlocklistToNative(options: { blockedNumbers: string[]; masterEnabled: boolean }): Promise<{ count: number }>;
}

const CallShieldNative = registerPlugin<CallShieldNativePluginInterface>('CallShieldNative');

export const AndroidTelecomBridge = {
  isNativeAndroid(): boolean {
    try {
      return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
    } catch {
      return false;
    }
  },

  async getPermissionStatus(): Promise<Partial<TelecomPermissionStatus> | null> {
    if (!this.isNativeAndroid()) return null;
    try {
      return await CallShieldNative.getPermissionStatus();
    } catch {
      return null;
    }
  },

  async requestPermission(key: keyof TelecomPermissionStatus): Promise<boolean | null> {
    if (!this.isNativeAndroid()) return null;
    try {
      if (key === 'hasCallScreeningRole') {
        const res = await CallShieldNative.requestCallScreeningRole();
        return res.granted;
      }
      if (key === 'hasOverlayPermission') {
        const res = await CallShieldNative.requestOverlayPermission();
        return res.granted;
      }
      if (key === 'hasNotificationsPermission') {
        const res = await CallShieldNative.requestNotificationsPermission();
        return res.granted;
      }
      return null;
    } catch {
      return null;
    }
  },

  async syncBlocklistToNative(blockedNumbers: string[], masterEnabled: boolean): Promise<void> {
    if (!this.isNativeAndroid()) return;
    try {
      await CallShieldNative.syncBlocklistToNative({ blockedNumbers, masterEnabled });
    } catch {
      // Ignore native bridge sync errors outside Android runtime
    }
  },
};
