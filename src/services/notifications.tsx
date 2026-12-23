import {
  createContext,
  type PropsWithChildren,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type NotificationVariantType = "positive" | "negative" | "warning" | "neutral";
export type NotificationType = { id: string; message: string; variant: NotificationVariantType };

export type NotificationContextValueType = {
  notifications: Array<NotificationType>;
  notify: (config: Omit<NotificationType, "id">) => void;
  dismiss: (id: NotificationType["id"]) => void;
  dismissAll: () => void;
};

export const NotificationContext = createContext<NotificationContextValueType | undefined>(undefined);

type NotificationProviderPropsType = PropsWithChildren<{ duration: number }>;

export function NotificationProvider(props: NotificationProviderPropsType) {
  const [notifications, setNotifications] = useState<Array<NotificationType>>([]);

  const timers = useRef<Map<NotificationType["id"], ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: NotificationType["id"]) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setNotifications((current) => current.filter((notification) => notification.id !== id));
  }, []);

  const notify = useCallback(
    (config: Omit<NotificationType, "id">) => {
      const notification: NotificationType = { id: crypto.randomUUID(), ...config };

      setNotifications((current) => [notification, ...current]);
      timers.current.set(
        notification.id,
        setTimeout(() => dismiss(notification.id), props.duration),
      );
    },
    [props.duration, dismiss],
  );

  const dismissAll = useCallback(() => {
    timers.current.forEach((timer) => clearTimeout(timer));
    timers.current.clear();
    setNotifications([]);
  }, []);

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => clearTimeout(timer));
      timers.current.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ notifications, notify, dismiss, dismissAll }),
    [notifications, notify, dismiss, dismissAll],
  );

  return <NotificationContext.Provider value={value}>{props.children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextValueType["notifications"] {
  const value = use(NotificationContext);

  if (value === undefined) throw new Error("useNotifications must be used within the NotificationContext");
  return value.notifications;
}

export function useNotify(): NotificationContextValueType["notify"] {
  const value = use(NotificationContext);

  if (value === undefined) throw new Error("useNotify must be used within the NotificationContext");
  return value.notify;
}

export function useDismiss(): NotificationContextValueType["dismiss"] {
  const value = use(NotificationContext);

  if (value === undefined) throw new Error("useDismiss must be used within the NotificationContext");
  return value.dismiss;
}

export function useDismissAll(): NotificationContextValueType["dismissAll"] {
  const value = use(NotificationContext);

  if (value === undefined) throw new Error("useDismissAll must be used within the NotificationContext");
  return value.dismissAll;
}
