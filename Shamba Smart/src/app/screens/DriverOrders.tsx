import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Package,
  Loader2,
  Truck,
  CircleCheckBig,
  MapPin,
  Phone,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router";
import { ordersApi } from "../utils/api";

interface DriverOrder {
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
    | "delivery_dispute"
    | "cancelled";
  delivery_status?: string;
  driver_name?: string;
  driver_phone?: string;
  created_at: string;
  items: any[];
}

function formatStatus(status?: string) {
  return String(status || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function DriverOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<DriverOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await ordersApi.getDeliveryOrders();
      setOrders(response.orders || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load driver orders");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const startDelivery = async (orderId: number) => {
    try {
      setUpdatingId(orderId);
      await ordersApi.updateStatus(orderId, "out_for_delivery");
      toast.success("Delivery started");
      await loadOrders();
    } catch (error: any) {
      toast.error(error.message || "Failed to start delivery");
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmGoodsArrived = async (orderId: number) => {
    try {
      setUpdatingId(orderId);
      await ordersApi.updateStatus(orderId, "delivered_pending_confirmation");
      toast.success("Goods marked as arrived. Waiting for buyer confirmation.");
      await loadOrders();
    } catch (error: any) {
      toast.error(error.message || "Failed to confirm goods arrival");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-5 border-b">
        <button
          type="button"
          onClick={() => navigate("/driver")}
          className="flex items-center gap-2 text-gray-700 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Driver Dashboard
        </button>

        <h1 className="text-2xl font-bold text-gray-900">Driver Orders</h1>
        <p className="text-gray-600">Manage delivery progress.</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl p-10 text-center border">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Loading driver orders...</p>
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
                </div>

                <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                  {formatStatus(order.status)}
                </span>
              </div>

              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-green-600 mt-0.5" />
                  <span>{order.delivery_location || "No delivery location"}</span>
                </div>

                {order.driver_phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-green-600" />
                    <span>{order.driver_phone}</span>
                  </div>
                )}

                <p>
                  Delivery status:{" "}
                  <span className="font-semibold">
                    {formatStatus(order.delivery_status)}
                  </span>
                </p>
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

              {order.status === "in_transit" && (
                <button
                  type="button"
                  onClick={() => startDelivery(order.id)}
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

              {order.status === "out_for_delivery" && (
                <button
                  type="button"
                  onClick={() => confirmGoodsArrived(order.id)}
                  disabled={updatingId === order.id}
                  className="w-full py-3 bg-purple-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                >
                  {updatingId === order.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CircleCheckBig className="w-5 h-5" />
                  )}
                  Confirm Goods Arrived
                </button>
              )}

              {order.status === "delivered_pending_confirmation" && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm text-yellow-700 font-medium">
                  Goods arrived. Waiting for buyer confirmation.
                </div>
              )}

              {order.status === "completed" && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-700 font-medium">
                  Buyer confirmed delivery. Order completed.
                </div>
              )}

              {order.status === "delivery_dispute" && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 font-medium">
                  Buyer reported an issue with this delivery.
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="text-center bg-white rounded-2xl p-10">
            <Package className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No driver orders found</p>
          </div>
        )}
      </div>
    </div>
  );
}