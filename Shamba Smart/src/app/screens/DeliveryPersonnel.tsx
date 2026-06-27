import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Package,
  Loader2,
  Truck,
  CircleCheckBig,
} from "lucide-react";
import { toast } from "sonner";
import { ordersApi } from "../utils/api";

interface DeliveryOrder {
  id: number;
  delivery_location: string;
  total_amount: number;
  status:
    | "processing"
    | "confirmed"
    | "in_transit"
    | "out_for_delivery"
    | "delivered_pending_confirmation"
    | "completed"
    | "cancelled";
  delivery_status?: string;
  created_at: string;
  items: any[];
}

function formatStatus(status: string) {
  return String(status || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function DeliveryPersonnel() {
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadOrders = async () => {
    try {
      setLoading(true);

      const response = await ordersApi.getDeliveryOrders();

      setOrders(response.orders || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load delivery orders");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (
    orderId: number,
    status: "out_for_delivery" | "delivered_pending_confirmation"
  ) => {
    try {
      setUpdatingId(orderId);

      await ordersApi.updateStatus(orderId, status);

      toast.success(
        status === "delivered_pending_confirmation"
          ? "Order marked as delivered. Waiting for buyer confirmation."
          : "Delivery started successfully."
      );

      await loadOrders();
    } catch (error: any) {
      toast.error(error.message || "Failed to update delivery");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-5 border-b">
        <button
          type="button"
          onClick={() => (window.location.href = "/market")}
          className="flex items-center gap-2 text-gray-700 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Market
        </button>

        <h1 className="text-2xl font-bold text-gray-900">
          Delivery Personnel
        </h1>
        <p className="text-gray-600">Manage assigned deliveries.</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl p-10 text-center border">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Loading deliveries...</p>
          </div>
        ) : orders.length > 0 ? (
          orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border shadow-sm p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-gray-900">ORD-{order.id}</h3>
                  <p className="text-sm text-gray-500">
                    {new Date(order.created_at).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    Deliver to: {order.delivery_location || "Not set"}
                  </p>
                </div>

                <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                  {formatStatus(order.status)}
                </span>
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <p className="font-semibold text-gray-900 mb-2">Items</p>

                {(order.items || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-sm py-1"
                  >
                    <span>
                      {item.product_name} ×{item.quantity}
                    </span>
                    <span>
                      KSh {Number(item.total_price || 0).toLocaleString()}
                    </span>
                  </div>
                ))}

                <div className="border-t mt-2 pt-2 flex justify-between font-bold">
                  <span>Total</span>
                  <span>
                    KSh {Number(order.total_amount || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {order.status === "confirmed" && (
                <button
                  type="button"
                  onClick={() => updateStatus(order.id, "out_for_delivery")}
                  disabled={updatingId === order.id}
                  className="w-full py-3 bg-blue-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                >
                  {updatingId === order.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Truck className="w-5 h-5" />
                  )}
                  Start Delivery
                </button>
              )}

              {(order.status === "in_transit" ||
                order.status === "out_for_delivery") && (
                <button
                  type="button"
                  onClick={() =>
                    updateStatus(order.id, "delivered_pending_confirmation")
                  }
                  disabled={updatingId === order.id}
                  className="w-full py-3 bg-purple-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                >
                  {updatingId === order.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CircleCheckBig className="w-5 h-5" />
                  )}
                  Mark as Delivered
                </button>
              )}

              {order.status === "delivered_pending_confirmation" && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm text-yellow-700 font-medium">
                  Delivered. Waiting for buyer confirmation.
                </div>
              )}

              {order.status === "completed" && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-700 font-medium">
                  Delivery completed and confirmed by buyer.
                </div>
              )}

              {order.status === "cancelled" && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 font-medium">
                  This order was cancelled.
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="text-center bg-white rounded-2xl p-10">
            <Package className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No delivery orders found</p>
          </div>
        )}
      </div>
    </div>
  );
}