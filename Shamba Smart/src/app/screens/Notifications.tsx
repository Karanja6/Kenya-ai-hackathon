import {
  ArrowLeft,
  Bell,
  AlertTriangle,
  Cloud,
  CheckCircle,
  Info,
  CreditCard,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

interface Notification {
  id: string;
  type: "alert" | "weather" | "success" | "info" | "payment";
  title: string;
  message: string;
  time: string;
  read: boolean;
}

const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: "0",
    type: "payment",
    title: "Payment Successful",
    message: "Your Premium subscription (KSh 300) has been activated successfully.",
    time: "1 hour ago",
    read: false,
  },
  {
    id: "1",
    type: "alert",
    title: "High Pest Risk",
    message: "Fall armyworm detected in nearby farms. Check your maize crops immediately.",
    time: "2 hours ago",
    read: false,
  },
  {
    id: "2",
    type: "weather",
    title: "Weather Alert",
    message: "Heavy rain expected in 3 days. Ensure proper drainage for your crops.",
    time: "5 hours ago",
    read: false,
  },
  {
    id: "3",
    type: "success",
    title: "Activity Completed",
    message: "You successfully marked 'Apply Fertilizer' as complete for Maize.",
    time: "1 day ago",
    read: false,
  },
  {
    id: "4",
    type: "info",
    title: "Market Update",
    message: "Maize prices increased by 12% in Nairobi. Good time to sell your produce!",
    time: "1 day ago",
    read: true,
  },
  {
    id: "5",
    type: "alert",
    title: "Low Soil Moisture",
    message: "Your tomato crop needs watering. Soil moisture is below optimal level.",
    time: "2 days ago",
    read: true,
  },
  {
    id: "6",
    type: "weather",
    title: "Sunny Week Ahead",
    message: "Clear weather expected for the next 7 days. Perfect for harvesting.",
    time: "3 days ago",
    read: true,
  },
];

export default function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] =
    useState<Notification[]>(INITIAL_NOTIFICATIONS);

  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<Record<string, number>>({});

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "alert":
        return <AlertTriangle className="w-6 h-6 text-red-600" />;
      case "weather":
        return <Cloud className="w-6 h-6 text-blue-600" />;
      case "success":
        return <CheckCircle className="w-6 h-6 text-green-600" />;
      case "payment":
        return <CreditCard className="w-6 h-6 text-purple-600" />;
      case "info":
        return <Info className="w-6 h-6 text-gray-600" />;
      default:
        return <Bell className="w-6 h-6 text-gray-600" />;
    }
  };

  const getNotificationBg = (type: string) => {
    switch (type) {
      case "alert":
        return "bg-red-50 border-red-200";
      case "weather":
        return "bg-blue-50 border-blue-200";
      case "success":
        return "bg-green-50 border-green-200";
      case "payment":
        return "bg-purple-50 border-purple-200";
      case "info":
        return "bg-gray-50 border-gray-200";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const clearNotification = (id: string) => {
    setNotifications((prev) =>
      prev.filter((notification) => notification.id !== id)
    );
  };

  const handleDragStart = (id: string, x: number) => {
    setDraggingId(id);
    setDragStartX(x);
  };

  const handleDragMove = (id: string, x: number) => {
    if (draggingId !== id || dragStartX === null) return;

    const distance = x - dragStartX;

    if (distance < 0) {
      setDragOffset((prev) => ({
        ...prev,
        [id]: Math.max(distance, -120),
      }));
    }
  };

  const handleDragEnd = (notification: Notification) => {
    const currentOffset = dragOffset[notification.id] || 0;

    if (notification.read && currentOffset <= -90) {
      clearNotification(notification.id);
    } else {
      setDragOffset((prev) => ({
        ...prev,
        [notification.id]: 0,
      }));
    }

    setDraggingId(null);
    setDragStartX(null);
  };

  const unreadNotifications = notifications.filter((n) => !n.read);
  const readNotifications = notifications.filter((n) => n.read);

  const renderNotification = (notification: Notification, isRead: boolean) => (
    <div key={notification.id} className="relative overflow-hidden rounded-2xl">
      {isRead && (
        <div className="absolute inset-y-0 right-0 w-28 bg-red-500 flex items-center justify-center text-white">
          <Trash2 className="w-5 h-5" />
        </div>
      )}

      <div
        onClick={() => markAsRead(notification.id)}
        onTouchStart={(e) =>
          handleDragStart(notification.id, e.touches[0].clientX)
        }
        onTouchMove={(e) =>
          handleDragMove(notification.id, e.touches[0].clientX)
        }
        onTouchEnd={() => handleDragEnd(notification)}
        onMouseDown={(e) => handleDragStart(notification.id, e.clientX)}
        onMouseMove={(e) => handleDragMove(notification.id, e.clientX)}
        onMouseUp={() => handleDragEnd(notification)}
        onMouseLeave={() => handleDragEnd(notification)}
        style={{
          transform: `translateX(${dragOffset[notification.id] || 0}px)`,
        }}
        className={`relative rounded-2xl p-4 border cursor-pointer hover:shadow-md transition-all ${
          isRead
            ? "bg-white border-gray-200 opacity-75"
            : getNotificationBg(notification.type)
        }`}
      >
        <div className="flex gap-3">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
              notification.type === "alert"
                ? "bg-red-100"
                : notification.type === "weather"
                ? "bg-blue-100"
                : notification.type === "success"
                ? "bg-green-100"
                : notification.type === "payment"
                ? "bg-purple-100"
                : "bg-gray-100"
            }`}
          >
            {getNotificationIcon(notification.type)}
          </div>

          <div className="flex-1">
            <div className="flex items-start justify-between mb-1">
              <h3 className="font-semibold text-gray-900">
                {notification.title}
              </h3>

              {!notification.read && (
                <span className="w-2 h-2 bg-green-600 rounded-full flex-shrink-0 mt-2"></span>
              )}
            </div>

            <p className="text-sm text-gray-700 mb-2">
              {notification.message}
            </p>

            <p className="text-xs text-gray-500">{notification.time}</p>

            {isRead && (
              <p className="text-xs text-gray-400 mt-2">
                Swipe left to clear
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-4 border-b border-gray-200 sticky top-0 z-10">
        <button
          onClick={() => navigate("/home")}
          className="flex items-center gap-2 text-gray-700 hover:text-gray-900 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Back</span>
        </button>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Notifications
            </h1>
            <p className="text-sm text-gray-600">
              {unreadNotifications.length} unread
            </p>
          </div>

          <Bell className="w-6 h-6 text-green-600" />
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {unreadNotifications.length > 0 && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-3">New</h2>

            <div className="space-y-3">
              {unreadNotifications.map((notification) =>
                renderNotification(notification, false)
              )}
            </div>
          </div>
        )}

        {readNotifications.length > 0 && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-3">Earlier</h2>

            <div className="space-y-3">
              {readNotifications.map((notification) =>
                renderNotification(notification, true)
              )}
            </div>
          </div>
        )}

        {notifications.length === 0 && (
          <div className="text-center py-12">
            <Bell className="w-16 h-16 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No notifications yet</p>
          </div>
        )}
      </div>
    </div>
  );
}