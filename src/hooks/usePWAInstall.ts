import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Global variable to capture event even before React mounts
let globalPrompt: BeforeInstallPromptEvent | null =
  typeof window !== 'undefined' ? (window as any).__pwaPrompt || null : null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalPrompt = e as BeforeInstallPromptEvent;
    (window as any).__pwaPrompt = e;
    window.dispatchEvent(new CustomEvent('pwa_prompt_ready'));
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => globalPrompt || (typeof window !== 'undefined' ? (window as any).__pwaPrompt : null)
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isChromeIOS, setIsChromeIOS] = useState(false);

  useEffect(() => {
    // Detect standalone mode (already running as installed app without browser bars)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent || '';
    const lowerUa = ua.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(lowerUa);
    const androidDevice = /android/.test(lowerUa);
    const inApp =
      /fbav|fban|fb_iab|instagram|line\/|whatsapp|micromessenger|snapchat|tiktok|musical_ly|; wv\)|\bwv\b|gsa\//.test(
        lowerUa
      );
    const chromeIos = iosDevice && /crios|fxios|edgios/.test(lowerUa);

    setIsIOS(iosDevice);
    setIsAndroid(androidDevice);
    setIsInAppBrowser(inApp);
    setIsChromeIOS(chromeIos);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      globalPrompt = e as BeforeInstallPromptEvent;
      (window as any).__pwaPrompt = e;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handlePromptReady = () => {
      if (globalPrompt) {
        setDeferredPrompt(globalPrompt);
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      globalPrompt = null;
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('pwa_prompt_ready', handlePromptReady);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('pwa_prompt_ready', handlePromptReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'manual'> => {
    const promptToUse = deferredPrompt || globalPrompt || (window as any).__pwaPrompt;
    if (!promptToUse) {
      return 'manual';
    }
    try {
      await promptToUse.prompt();
      const { outcome } = await promptToUse.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        globalPrompt = null;
        setDeferredPrompt(null);
        return 'accepted';
      }
      return 'dismissed';
    } catch (err) {
      console.warn('Install prompt error:', err);
      return 'manual';
    }
  };

  return {
    isInstallable: !!(deferredPrompt || globalPrompt || (typeof window !== 'undefined' && (window as any).__pwaPrompt)),
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isChromeIOS,
    install,
    deferredPrompt: deferredPrompt || globalPrompt,
  };
}
