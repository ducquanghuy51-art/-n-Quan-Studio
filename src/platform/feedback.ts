import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export async function feedback(kind: 'select' | 'capture' | 'finish'): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === 'finish') await Haptics.notification({ type: NotificationType.Success });
      else await Haptics.impact({ style: kind === 'capture' ? ImpactStyle.Medium : ImpactStyle.Light });
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(kind === 'finish' ? [20, 35, 25] : kind === 'capture' ? 20 : 8);
    }
  } catch {
    // Haptics are optional on devices without a vibration motor.
  }
}
