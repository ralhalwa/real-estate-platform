export const mobileCustomer = process.env.NEXT_PUBLIC_MAKAN_MOBILE === '1';

const authScheme = 'com.makan.customer:';
const authHost = 'auth';

type NativeApp = {
 getLaunchUrl(): Promise<{url: string} | undefined>;
 addListener(event: 'appUrlOpen', callback: (event: {url: string}) => void): {remove(): Promise<void>};
};

function nativeApp() {
 if (!mobileCustomer || typeof window === 'undefined') return undefined;
 const {Capacitor} = window as Window & {Capacitor?: {isNativePlatform(): boolean; Plugins: {App?: NativeApp}}};
 return Capacitor?.isNativePlatform() ? Capacitor.Plugins.App : undefined;
}

export function customerAuthOrigin() {
 return nativeApp() ? authScheme + '//' + authHost : window.location.origin;
}

export function listenForMobileAuth() {
 const app = nativeApp();
 if (!app) return;

 let disposed = false;
 let handled = false;
 function open({url}: {url: string}) {
  if (disposed || handled) return;
  let callback: URL;
  try { callback = new URL(url); } catch { return; }
  const intent = callback.searchParams.get('auth');
  if (callback.protocol !== authScheme || callback.hostname !== authHost || callback.pathname !== '/' ||
   (intent !== 'signup' && intent !== 'recovery')) return;

  // The native build uses PKCE. Forward only the code and error fields to the local bundle.
  const params = new URLSearchParams({auth: intent});
  for (const key of ['code', 'sb_flow_id', 'error', 'error_code', 'error_description']) {
   const value = callback.searchParams.get(key) ?? new URLSearchParams(callback.hash.slice(1)).get(key);
   if (value) params.set(key, value);
  }
  if (!params.has('code') && !['error', 'error_code', 'error_description'].some(key => params.has(key))) return;
  handled = true;
  sessionStorage.setItem('makan-native-launch-checked', '1');
  window.location.replace('/?' + params);
 }

 const listener = app.addListener('appUrlOpen', open);
 if (!sessionStorage.getItem('makan-native-launch-checked')) {
  void app.getLaunchUrl().then(result => { if (result) open(result); }).catch(console.error);
 }
 return () => {
  disposed = true;
  void listener.remove().catch(console.error);
 };
}
