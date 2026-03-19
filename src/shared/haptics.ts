let hapticsAvailable = false;
let HapticsPlugin: any = null;

async function init() {
  try {
    const mod = await import('@capacitor/haptics');
    HapticsPlugin = mod.Haptics;
    hapticsAvailable = true;
  } catch {
    hapticsAvailable = false;
  }
}

init();

export const Haptics = {
  async light() {
    if (!hapticsAvailable) return;
    try {
      await HapticsPlugin.impact({ style: 'LIGHT' });
    } catch { /* noop */ }
  },

  async medium() {
    if (!hapticsAvailable) return;
    try {
      await HapticsPlugin.impact({ style: 'MEDIUM' });
    } catch { /* noop */ }
  },

  async heavy() {
    if (!hapticsAvailable) return;
    try {
      await HapticsPlugin.impact({ style: 'HEAVY' });
    } catch { /* noop */ }
  },

  async notification(type: 'SUCCESS' | 'WARNING' | 'ERROR' = 'SUCCESS') {
    if (!hapticsAvailable) return;
    try {
      await HapticsPlugin.notification({ type });
    } catch { /* noop */ }
  },

  async vibrate(duration = 300) {
    if (!hapticsAvailable) return;
    try {
      await HapticsPlugin.vibrate({ duration });
    } catch { /* noop */ }
  },

  async whipCrack() {
    if (!hapticsAvailable) return;
    try {
      await HapticsPlugin.impact({ style: 'HEAVY' });
      await new Promise(r => setTimeout(r, 50));
      await HapticsPlugin.impact({ style: 'LIGHT' });
      await new Promise(r => setTimeout(r, 30));
      await HapticsPlugin.impact({ style: 'MEDIUM' });
    } catch { /* noop */ }
  },
};
