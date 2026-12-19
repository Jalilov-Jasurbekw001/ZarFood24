import { Alert, Platform } from 'react-native';

export type AlertButtonStyle = 'default' | 'cancel' | 'destructive';

export type AlertButton = {
  text?: string;
  onPress?: () => void;
  style?: AlertButtonStyle;
};

export type AlertOptions = {
  cancelable?: boolean;
  onDismiss?: () => void;
};

export type AlertRequest = {
  title: string;
  message?: string;
  buttons: AlertButton[];
  options?: AlertOptions;
};

type Listener = (request: AlertRequest | null) => void;

let listener: Listener | null = null;

/** WebAlertHost komponenti shu yerga obuna bo'ladi. */
export function subscribeAlert(fn: Listener): () => void {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

/**
 * `Alert.alert` o'rnini bosuvchi yordamchi.
 *
 * Native (Android/iOS) da oddiy React Native `Alert.alert` ishlatiladi.
 * Web'da esa `Alert.alert` hech narsa ko'rsatmaydi (react-native-web
 * cheklovi), shuning uchun ilova ichidagi oddiy dialog (WebAlertHost)
 * ochiladi. Signaturasi `Alert.alert` bilan bir xil.
 */
export function alert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
  options?: AlertOptions,
): void {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons, options);
    return;
  }

  if (!listener) {
    // Host ulanmagan bo'lsa ham chaqiruvchi qulfi ochiq qolishi uchun.
    options?.onDismiss?.();
    return;
  }

  listener({
    title,
    message,
    buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }],
    options,
  });
}
