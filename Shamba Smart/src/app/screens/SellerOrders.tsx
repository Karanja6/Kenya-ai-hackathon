import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Package,
  Loader2,
  CheckCircle,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ordersApi, authApi } from "../utils/api";

interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface Driver {
  id: number;
  full_name: string;
  farmer_id: string;
  contact: string;
  vehicle_type?: string;
  vehicle_registration?: string;
  driver_rating?: number;
}

type SellerOrderStatus =
  | "processing"
  | "confirmed"
  | "in_transit"
  | "out_for_delivery"
  | "delivered_pending_confirmation"
  | "completed"
  | "delivery_dispute"
  | "cancelled";

interface SellerOrder {
  id: number;
  user_id: number;
  seller_id: number;
  delivery_location: string;
  delivery_fee: number;
  total_amount: number;
  status: SellerOrderStatus;
  delivery_status?: string;
  delivery_request_status?: string;
  driver_name?: string;
  driver_phone?: string;
  driver_email?: string;
  delivery_person_id?: number;
  created_at: string;
  items: OrderItem[];
}

function formatStatus(status?: string) {
  return String(status || "processing")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getStatusClass(status: SellerOrderStatus) {
  switch (status) {
    case "processing":
      return "bg-yellow-100 text-yellow-700";
    case "confirmed":
      return "bg-blue-100 text-blue-700";
    case "in_transit":
    case "out_for_delivery":
      return "bg-purple-100 text-purple-700";
    case "delivered_pending_confirmation":
      return "bg-orange-100 text-orange-700";
    case "completed":
      return "bg-green-100 text-green-700";
    case "delivery_dispute":
      return "bg-red-100 text-red-700";
    case "cancelled":
      return "bg-gray-100 text-gray-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

export default function SellerOrders() {
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [showDeliveryForm, setShowDeliveryForm] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedDriverEmail, setSelectedDriverEmail] = useState("");

  const loadOrders = async () => {
    try {
      setLoading(true);

      const ordersResponse = await ordersApi.getSellerOrders();
      setOrders(ordersResponse.orders || []);

      const driversResponse = await authApi.getDrivers();
      setDrivers(driversResponse.drivers || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load seller orders");
      setOrders([]);
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (
    orderId: number,
    status: "confirmed" | "cancelled"
  ) => {
    try {
      setUpdatingId(orderId);
      await ordersApi.updateStatus(orderId, status);
      toast.success(`Order marked as ${formatStatus(status)}`);
      await loadOrders();
    } catch (error: any) {
      toast.error(error.message || "Failed to update order");
    } finally {
      setUpdatingId(null);
    }
  };

  const openDeliveryForm = (orderId: number) => {
    setSelectedOrderId(orderId);
    setSelectedDriverEmail("");
    setShowDeliveryForm(true);
  };

  const closeDeliveryForm = () => {
    setShowDeliveryForm(false);
    setSelectedOrderId(null);
    setSelectedDriverEmail("");
  };

  const submitDeliveryForm = async () => {
    if (!selectedOrderId) return;

    if (!selectedDriverEmail) {
      toast.error("Select a registered driver");
      return;
    }

    try {
      setUpdatingId(selectedOrderId);

      await ordersApi.requestDelivery(selectedOrderId, {
        driver_email: selectedDriverEmail,
      });

      toast.success("Delivery request sent to driver");
      closeDeliveryForm();
      await loadOrders();
    } catch (error: any) {
      toast.error(error.message || "Failed to request delivery");
    } finally {
      setUpdatingId(null);
    }
  };

  const goBack = () => {
    window.location.href = "/market";
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-5 border-b">
        <button
          type="button"
          onClick={goBack}
          className="flex items-center gap-2 text-gray-700 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Market
        </button>

        <h1 className="text-2xl font-bold text-gray-900">Seller Orders</h1>
        <p className="text-gray-600">Confirm and manage incoming buyer orders.</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl p-10 text-center border">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Loading seller orders...</p>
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
                    Delivery: {order.delivery_location || "Not set"}
                  </p>

                  {order.driver_name && (
                    <p className="text-sm text-gray-600 mt-1">
                      Driver: {order.driver_name}{" "}
                      {order.driver_phone ? `(${order.driver_phone})` : ""}
                    </p>
                  )}
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusClass(
                    order.status
                  )}`}
                >
                  {formatStatus(order.status)}
                </span>
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <p className="font-semibold text-gray-900 mb-2">Items</p>

                {(order.items || []).map((item) => (
                  <div key={item.id} className="flex justify-between text-sm py-1">
                    <span>
                      {item.product_name} ×{item.quantity}
                    </span>
                    <span>KSh {Number(item.total_price || 0).toLocaleString()}</span>
                  </div>
                ))}

                <div className="border-t mt-2 pt-2 flex justify-between font-bold">
                  <span>Total</span>
                  <span>KSh {Number(order.total_amount || 0).toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-2">
                {order.status === "processing" && (
                  <button
                    type="button"
                    onClick={() => updateStatus(order.id, "confirmed")}
                    disabled={updatingId === order.id}
                    className="w-full py-3 bg-green-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                  >
                    {updatingId === order.id ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <CheckCircle className="w-5 h-5" />
                    )}
                    Confirm Order
                  </button>
                )}

                {order.status === "confirmed" && (
                  <button
                    type="button"
                    onClick={() => openDeliveryForm(order.id)}
                    disabled={updatingId === order.id}
                    className="w-full py-3 bg-blue-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                  >
                    {updatingId === order.id ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Truck className="w-5 h-5" />
                    )}
                    Send to Driver
                  </button>
                )}

                {(order.status === "in_transit" ||
                  order.status === "out_for_delivery") && (
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-sm text-purple-700 font-medium">
                    Order is with the driver. Waiting for delivery.
                  </div>
                )}

                {order.status === "delivered_pending_confirmation" && (
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-sm text-orange-700 font-medium">
                    Driver marked this as delivered. Waiting for buyer confirmation.
                  </div>
                )}

                {order.status === "completed" && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-700 font-medium">
                    Buyer confirmed delivery. Order completed.
                  </div>
                )}

                {order.status === "delivery_dispute" && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 font-medium">
                    Buyer reported a delivery issue. Please follow up.
                  </div>
                )}

                {order.status === "cancelled" && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm text-gray-700 font-medium">
                    This order was cancelled.
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center bg-white rounded-2xl p-10">
            <Package className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No incoming seller orders found</p>
          </div>
        )}
      </div>

      {showDeliveryForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between p-5 border-b">
              <div>
                <h2 className="font-bold text-lg text-gray-900">
                  Select Driver
                </h2>
                <p className="text-sm text-gray-500">
                  Select a registered driver using their email.
                </p>
              </div>

              <button
                type="button"
                onClick={closeDeliveryForm}
                className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <select
                value={selectedDriverEmail}
                onChange={(e) => setSelectedDriverEmail(e.target.value)}
                className="w-full px-4 py-3 border rounded-xl"
              >
                <option value="">Select registered driver</option>

                {drivers.map((driver) => (
                  <option key={driver.farmer_id} value={driver.farmer_id}>
                    {driver.farmer_id} - {driver.full_name} - {driver.contact}
                  </option>
                ))}
              </select>

              {drivers.length === 0 && (
                <p className="text-sm text-red-500">
                  No drivers found. Make sure some users have role set to driver.
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={closeDeliveryForm}
                  className="py-3 border rounded-xl font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={submitDeliveryForm}
                  disabled={updatingId === selectedOrderId}
                  className="py-3 bg-green-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                >
                  {updatingId === selectedOrderId && (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  )}
                  Send Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}