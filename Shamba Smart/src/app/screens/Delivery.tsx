import { useEffect, useState } from "react";
import {
  Package,
  MapPin,
  Clock,
  CheckCircle,
  Truck,
  Phone,
  ArrowLeft,
  MessageCircle,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router";
import ChatModal from "../components/ChatModal";

interface DeliveryItem {
  id: string;
  orderNumber: string;
  product: string;
  status: "pending" | "in_transit" | "delivered";
  location: string;
  estimatedTime: string;
  driverName?: string;
  driverPhone?: string;
  trackingSteps: {
    label: string;
    completed: boolean;
    time?: string;
  }[];
}

const DEFAULT_DELIVERIES: DeliveryItem[] = [
  {
    id: "1",
    orderNumber: "ORD-2026-001",
    product: "NPK Fertilizer - 50kg",
    status: "in_transit",
    location: "Nairobi - Nakuru Highway",
    estimatedTime: "2 hours",
    driverName: "James Kimani",
    driverPhone: "0712345678",
    trackingSteps: [
      { label: "Order Placed", completed: true, time: "Apr 28, 10:30 AM" },
      { label: "Order Confirmed", completed: true, time: "Apr 28, 10:45 AM" },
      { label: "Out for Delivery", completed: true, time: "Apr 29, 8:00 AM" },
      { label: "Delivered", completed: false },
    ],
  },
];

export default function Delivery() {
  const navigate = useNavigate();

  const [deliveries, setDeliveries] = useState<DeliveryItem[]>([]);
  const [selectedDelivery, setSelectedDelivery] =
    useState<DeliveryItem | null>(null);

  const [showChatModal, setShowChatModal] = useState(false);
  const [chatDriver, setChatDriver] = useState<DeliveryItem | null>(null);

  useEffect(() => {
    const savedDeliveries = JSON.parse(
      localStorage.getItem("myDeliveries") || "[]"
    );

    const mergedDeliveries = [...savedDeliveries, ...DEFAULT_DELIVERIES];

    const uniqueDeliveries = mergedDeliveries.filter(
      (delivery, index, self) =>
        index === self.findIndex((item) => item.id === delivery.id)
    );

    setDeliveries(uniqueDeliveries);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "in_transit":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "delivered":
        return "bg-green-100 text-green-700 border-green-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-5 h-5" />;
      case "in_transit":
        return <Truck className="w-5 h-5" />;
      case "delivered":
        return <CheckCircle className="w-5 h-5" />;
      default:
        return <Package className="w-5 h-5" />;
    }
  };

  const openDriverChat = (delivery: DeliveryItem) => {
    setChatDriver(delivery);
    setShowChatModal(true);
  };

  const cancelBooking = (delivery: DeliveryItem) => {
    if (delivery.status === "delivered") {
      toast.error("Delivered orders cannot be cancelled");
      return;
    }

    const savedDeliveries: DeliveryItem[] = JSON.parse(
      localStorage.getItem("myDeliveries") || "[]"
    );

    const updatedSavedDeliveries = savedDeliveries.filter(
      (item) => item.id !== delivery.id
    );

    localStorage.setItem(
      "myDeliveries",
      JSON.stringify(updatedSavedDeliveries)
    );

    const bookedDeliveryServices: string[] = JSON.parse(
      localStorage.getItem("bookedDeliveryServices") || "[]"
    );

    const updatedBookedServices = bookedDeliveryServices.filter(
      (serviceId) => !delivery.id.startsWith(`${serviceId}-`)
    );

    localStorage.setItem(
      "bookedDeliveryServices",
      JSON.stringify(updatedBookedServices)
    );

    const updatedUiDeliveries = deliveries.filter(
      (item) => item.id !== delivery.id
    );

    setDeliveries(updatedUiDeliveries);
    setSelectedDelivery(null);

    toast.success(
      "Booking cancelled successfully. Your refund is being processed and may take up to 2 business days."
    );
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-6 border-b border-gray-200">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-700 mb-4"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          My Deliveries
        </h1>

        <p className="text-gray-600">Track My Truck</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        {deliveries.map((delivery) => (
          <div
            key={delivery.id}
            onClick={() => setSelectedDelivery(delivery)}
            className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`text-xs font-medium px-3 py-1 rounded-full border flex items-center gap-1 ${getStatusColor(
                      delivery.status
                    )}`}
                  >
                    {getStatusIcon(delivery.status)}
                    {delivery.status.replace("_", " ").toUpperCase()}
                  </span>
                </div>

                <h3 className="font-semibold text-gray-900 mb-1">
                  {delivery.product}
                </h3>

                <p className="text-sm text-gray-600">
                  Order: {delivery.orderNumber}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <MapPin className="w-4 h-4" />
                <span>{delivery.location}</span>
              </div>

              <div className="flex items-center gap-2 text-gray-600">
                <Clock className="w-4 h-4" />
                <span>ETA: {delivery.estimatedTime}</span>
              </div>

              {delivery.driverName && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    openDriverChat(delivery);
                  }}
                  className="mt-3 w-full bg-blue-50 border border-blue-200 rounded-xl p-3 hover:bg-blue-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                      <MessageCircle className="w-5 h-5 text-blue-600" />
                    </div>

                    <div className="flex-1 text-left">
                      <h3 className="font-semibold text-gray-900">
                        Chat with Driver
                      </h3>

                      <p className="text-sm text-gray-600">
                        Ask about delivery progress
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {delivery.status !== "delivered" && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    cancelBooking(delivery);
                  }}
                  className="mt-3 w-full bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 hover:bg-red-100 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <XCircle className="w-5 h-5" />
                  Cancel Booking
                </button>
              )}
            </div>
          </div>
        ))}

        {deliveries.length === 0 && (
          <div className="text-center py-12">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No deliveries yet</p>
          </div>
        )}
      </div>

      {selectedDelivery && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-gray-200">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">
                  Delivery Details
                </h3>

                <p className="text-sm text-gray-600">
                  {selectedDelivery.orderNumber}
                </p>
              </div>

              <button
                onClick={() => setSelectedDelivery(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                ×
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="bg-gray-50 rounded-xl p-4">
                <h4 className="font-semibold text-gray-900 mb-2">
                  {selectedDelivery.product}
                </h4>

                <div
                  className={`inline-flex items-center gap-1 text-xs font-medium px-3 py-1 rounded-full border ${getStatusColor(
                    selectedDelivery.status
                  )}`}
                >
                  {getStatusIcon(selectedDelivery.status)}
                  {selectedDelivery.status.replace("_", " ").toUpperCase()}
                </div>
              </div>

              {selectedDelivery.driverName &&
                selectedDelivery.driverPhone && (
                  <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                    <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Truck className="w-5 h-5 text-green-600" />
                      Driver Information
                    </h4>

                    <div className="space-y-2">
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">Name:</span>{" "}
                        {selectedDelivery.driverName}
                      </p>

                      <a
                        href={`tel:${selectedDelivery.driverPhone}`}
                        className="flex items-center gap-2 text-sm text-green-700 hover:text-green-800 font-medium"
                      >
                        <Phone className="w-4 h-4" />
                        <span className="underline">
                          {selectedDelivery.driverPhone}
                        </span>
                      </a>
                    </div>
                  </div>
                )}

              <div>
                <h4 className="font-semibold text-gray-900 mb-3">
                  Tracking Timeline
                </h4>

                <div className="space-y-4">
                  {selectedDelivery.trackingSteps.map((step, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            step.completed ? "bg-green-100" : "bg-gray-100"
                          }`}
                        >
                          {step.completed ? (
                            <CheckCircle className="w-5 h-5 text-green-600" />
                          ) : (
                            <div className="w-2 h-2 bg-gray-400 rounded-full" />
                          )}
                        </div>

                        {index <
                          selectedDelivery.trackingSteps.length - 1 && (
                          <div
                            className={`w-0.5 h-12 ${
                              step.completed ? "bg-green-300" : "bg-gray-200"
                            }`}
                          />
                        )}
                      </div>

                      <div className="flex-1 pb-4">
                        <h5
                          className={`font-medium ${
                            step.completed ? "text-gray-900" : "text-gray-400"
                          }`}
                        >
                          {step.label}
                        </h5>

                        {step.time && (
                          <p className="text-sm text-gray-500 mt-1">
                            {step.time}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                <div className="flex items-start gap-3 mb-2">
                  <MapPin className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />

                  <div>
                    <p className="font-medium text-blue-900">
                      Current Location
                    </p>

                    <p className="text-sm text-blue-700">
                      {selectedDelivery.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />

                  <div>
                    <p className="font-medium text-blue-900">
                      Estimated Arrival
                    </p>

                    <p className="text-sm text-blue-700">
                      {selectedDelivery.estimatedTime}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-gray-200 space-y-3">
              {selectedDelivery.status !== "delivered" && (
                <button
                  type="button"
                  onClick={() => cancelBooking(selectedDelivery)}
                  className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <XCircle className="w-5 h-5" />
                  Cancel Booking
                </button>
              )}

              <button
                onClick={() => setSelectedDelivery(null)}
                className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ChatModal
        open={showChatModal}
        onClose={() => setShowChatModal(false)}
        recipientName={chatDriver?.driverName || "Driver"}
        recipientType="driver"
        subtitle={chatDriver?.location}
        storageKey={
          chatDriver ? `delivery-tracking-chat-${chatDriver.id}` : undefined
        }
        initialMessages={
          chatDriver
            ? [
                {
                  from: "them",
                  text: `Hello, this is ${chatDriver.driverName}. Your delivery is currently on the way.`,
                  time: "Now",
                },
              ]
            : []
        }
      />
    </div>
  );
}