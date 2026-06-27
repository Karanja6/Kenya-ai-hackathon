import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Package,
  ChevronDown,
  ChevronUp,
  Truck,
  CheckCircle2,
  Clock,
  RotateCcw,
  MapPin,
  ShoppingBag,
  Circle,
  Loader2,
  Phone,
  User,
  AlertTriangle,
  Star,
  X,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { ordersApi } from "../utils/api";

interface OrderItem {
  id: string | number;
  product_id?: string | number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  reviewed?: boolean;
}

type OrderStatus =
  | "Processing"
  | "Preparing Order"
  | "In Transit"
  | "Awaiting Confirmation"
  | "Completed"
  | "Delivery Dispute"
  | "Cancelled";

interface Order {
  id: string;
  rawId: string | number;
  items: OrderItem[];
  itemsTotal: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryLocation: string;
  status: OrderStatus;
  backendStatus: string;
  createdAt: string;
  driverName?: string;
  driverPhone?: string;
  deliveryStatus?: string;
}

interface ProductReview {
  product_id: string | number;
  product_name: string;
  rating: number;
  feedback: string;
}

const STATUS_CONFIG: Record<
  OrderStatus,
  { color: string; icon: any; step: number }
> = {
  Processing: {
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    icon: Clock,
    step: 0,
  },
  "Preparing Order": {
    color: "bg-blue-100 text-blue-800 border-blue-200",
    icon: Package,
    step: 1,
  },
  "In Transit": {
    color: "bg-purple-100 text-purple-800 border-purple-200",
    icon: Truck,
    step: 2,
  },
  "Awaiting Confirmation": {
    color: "bg-orange-100 text-orange-800 border-orange-200",
    icon: Clock,
    step: 3,
  },
  Completed: {
    color: "bg-green-100 text-green-800 border-green-200",
    icon: CheckCircle2,
    step: 4,
  },
  "Delivery Dispute": {
    color: "bg-red-100 text-red-800 border-red-200",
    icon: AlertTriangle,
    step: 3,
  },
  Cancelled: {
    color: "bg-gray-100 text-gray-700 border-gray-200",
    icon: X,
    step: 0,
  },
};

const TIMELINE_STEPS: OrderStatus[] = [
  "Processing",
  "Preparing Order",
  "In Transit",
  "Awaiting Confirmation",
  "Completed",
];

function normalizeStatus(status: string): OrderStatus {
  const value = String(status || "").toLowerCase();

  if (
    value === "confirmed" ||
    value === "preparing" ||
    value === "preparing_order"
  ) {
    return "Preparing Order";
  }

  if (
    value === "in_transit" ||
    value === "out_for_delivery" ||
    value === "out for delivery"
  ) {
    return "In Transit";
  }

  if (value === "delivered_pending_confirmation") {
    return "Awaiting Confirmation";
  }

  if (value === "completed" || value === "delivered") return "Completed";
  if (value === "delivery_dispute") return "Delivery Dispute";
  if (value === "cancelled") return "Cancelled";

  return "Processing";
}

function formatDeliveryStatus(status?: string) {
  if (!status) return "Not assigned";

  return String(status)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatOrder(row: any): Order {
  const items: OrderItem[] = Array.isArray(row.items) ? row.items : [];

  const itemsTotal = items.reduce(
    (sum, item) => sum + Number(item.total_price || 0),
    0
  );

  return {
    id: `ORD-${row.id}`,
    rawId: row.id,
    items,
    itemsTotal,
    deliveryFee: Number(row.delivery_fee || 0),
    totalAmount: Number(row.total_amount || itemsTotal),
    deliveryLocation: row.delivery_location || "Not set",
    status: normalizeStatus(row.status),
    backendStatus: String(row.status || ""),
    createdAt: row.created_at
      ? new Date(row.created_at).toLocaleString()
      : "Not set",
    driverName: row.driver_name || "",
    driverPhone: row.driver_phone || "",
    deliveryStatus: row.delivery_status || "",
  };
}

function RatingInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <p className="text-sm font-semibold text-gray-700 mb-2">{label}</p>

      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            key={rating}
            type="button"
            onClick={() => onChange(rating)}
            className="p-1"
          >
            <Star
              className={`w-6 h-6 ${
                rating <= value
                  ? "text-yellow-500 fill-yellow-500"
                  : "text-gray-300"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function OrderTimeline({ status }: { status: OrderStatus }) {
  const currentStep = STATUS_CONFIG[status]?.step ?? 0;

  return (
    <div className="flex items-center gap-0 mt-4 mb-1">
      {TIMELINE_STEPS.map((step, index) => {
        const completed = index <= currentStep;
        const isLast = index === TIMELINE_STEPS.length - 1;

        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1 min-w-0">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  completed
                    ? "bg-green-600 text-white"
                    : "bg-gray-100 text-gray-400 border border-gray-200"
                }`}
              >
                {completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Circle className="w-2.5 h-2.5" />
                )}
              </div>

              <span
                className={`text-[9px] font-medium text-center leading-tight max-w-[58px] ${
                  completed ? "text-green-700" : "text-gray-400"
                }`}
              >
                {step}
              </span>
            </div>

            {!isLast && (
              <div
                className={`flex-1 h-0.5 mx-1 mb-4 ${
                  index < currentStep ? "bg-green-500" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function OrderCard({
  order,
  onOrderUpdated,
}: {
  order: Order;
  onOrderUpdated: () => Promise<void>;
}) {
  const navigate = useNavigate();

  const [expanded, setExpanded] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [driverRating, setDriverRating] = useState(0);
  const [productReviews, setProductReviews] = useState<ProductReview[]>([]);
  const [issueType, setIssueType] = useState("not_received");
  const [issueDescription, setIssueDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const statusCfg = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.Processing;
  const StatusIcon = statusCfg.icon;

  const openFeedbackModal = () => {
    setProductReviews(
      order.items.map((item) => ({
        product_id: item.product_id || item.id,
        product_name: item.product_name,
        rating: 0,
        feedback: "",
      }))
    );

    setDriverRating(0);
    setShowFeedbackModal(true);
  };

  const updateProductReview = (
    productId: string | number,
    updates: Partial<ProductReview>
  ) => {
    setProductReviews((prev) =>
      prev.map((review) =>
        String(review.product_id) === String(productId)
          ? { ...review, ...updates }
          : review
      )
    );
  };

  const handleReorder = () => {
    const existingCart = JSON.parse(localStorage.getItem("cart") || "[]");

    const reorderItems = order.items.map((item) => ({
      id: item.product_id || item.id,
      name: item.product_name,
      price: `KSh ${Number(item.unit_price || 0).toLocaleString()}`,
      priceValue: Number(item.unit_price || 0),
      location: order.deliveryLocation,
      image:
        "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400",
      quantity: item.quantity,
      total: Number(item.total_price || 0),
    }));

    localStorage.setItem(
      "cart",
      JSON.stringify([...existingCart, ...reorderItems])
    );

    toast.success("Items added to cart!");
    navigate("/cart");
  };

  const confirmDelivery = async (skipFeedback = false) => {
    try {
      setSubmitting(true);

      const filledReviews = productReviews.filter(
        (review) => review.rating > 0 || review.feedback.trim()
      );

      if (!skipFeedback && filledReviews.length === 0 && driverRating === 0) {
        toast.error("Rate at least one product or tap Skip");
        return;
      }

      await ordersApi.confirmDelivery(order.rawId, {
        driver_rating: skipFeedback || driverRating === 0 ? null : driverRating,
        product_feedbacks: skipFeedback
          ? []
          : productReviews.map((review) => ({
              product_id: review.product_id,
              rating: review.rating || null,
              feedback: review.feedback.trim(),
            })),
      });

      toast.success("Delivery confirmed successfully");
      setShowFeedbackModal(false);
      await onOrderUpdated();
    } catch (error: any) {
      toast.error(error.message || "Failed to confirm delivery");
    } finally {
      setSubmitting(false);
    }
  };

  const reportIssue = async () => {
    try {
      setSubmitting(true);

      await ordersApi.reportIssue(order.rawId, {
        issue_type: issueType,
        issue_description: issueDescription,
      });

      toast.success("Delivery issue reported");
      setShowIssueModal(false);
      await onOrderUpdated();
    } catch (error: any) {
      toast.error(error.message || "Failed to report issue");
    } finally {
      setSubmitting(false);
    }
  };

  const pendingReviewItems = order.items.filter((item) => !item.reviewed);

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div
          className="p-5 cursor-pointer"
          onClick={() => setExpanded((prev) => !prev)}
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="font-bold text-gray-900 text-sm truncate">
                  {order.id}
                </span>

                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${statusCfg.color}`}
                >
                  <StatusIcon className="w-3 h-3" />
                  {order.status}
                </span>
              </div>

              <p className="text-xs text-gray-400">{order.createdAt}</p>
            </div>

            <div className="text-right flex-shrink-0">
              <p className="font-bold text-green-600 text-base">
                KSh {order.totalAmount.toLocaleString()}
              </p>

              <p className="text-xs text-gray-400">
                {order.items.length} item{order.items.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          <p className="text-sm text-gray-600 truncate mb-3">
            {order.items
              .map((item) => `${item.product_name} ×${item.quantity}`)
              .join(", ")}
          </p>

          <OrderTimeline status={order.status} />

          {order.status === "Preparing Order" && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 mt-4">
              <p className="text-sm font-semibold text-blue-800">
                Seller is preparing your order.
              </p>
              <p className="text-xs text-blue-700 mt-1">
                It will move to transit once a driver picks it up.
              </p>
            </div>
          )}

          {(order.status === "In Transit" ||
            order.status === "Awaiting Confirmation") && (
            <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 mt-4 space-y-2">
              <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide">
                Driver Details
              </p>

              <div className="flex items-center gap-2 text-sm text-purple-900">
                <User className="w-4 h-4 text-purple-600" />
                <span>{order.driverName || "Driver not assigned yet"}</span>
              </div>

              {order.driverPhone && (
                <div className="flex items-center gap-2 text-sm text-purple-900">
                  <Phone className="w-4 h-4 text-purple-600" />
                  <span>{order.driverPhone}</span>
                </div>
              )}

              <p className="text-xs text-purple-700">
                Status: {formatDeliveryStatus(order.deliveryStatus)}
              </p>
            </div>
          )}

          {order.status === "Awaiting Confirmation" && (
            <div
              className="bg-orange-50 border border-orange-200 rounded-xl p-3 mt-4"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="text-sm font-semibold text-orange-800 mb-2">
                Driver marked this order as delivered.
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={openFeedbackModal}
                  className="py-2 bg-green-600 text-white rounded-xl text-sm font-semibold"
                >
                  Confirm & Review
                </button>

                <button
                  type="button"
                  onClick={() => setShowIssueModal(true)}
                  className="py-2 bg-red-600 text-white rounded-xl text-sm font-semibold"
                >
                  Report Issue
                </button>
              </div>
            </div>
          )}

          {order.status === "Completed" && pendingReviewItems.length > 0 && (
            <div
              className="bg-white border border-orange-200 rounded-xl p-3 mt-4"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="font-bold text-gray-900 mb-2">Pending Reviews</p>

              {pendingReviewItems.map((item) => (
                <div
                  key={`${order.id}-${item.product_id || item.id}`}
                  className="flex items-center justify-between border rounded-xl p-3 mb-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {item.product_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      Order no: {order.rawId}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={openFeedbackModal}
                    className="text-orange-600 text-sm font-semibold"
                  >
                    Rate this product
                  </button>
                </div>
              ))}
            </div>
          )}

          {order.status === "Delivery Dispute" && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-4 text-sm text-red-700 font-medium">
              You reported an issue for this delivery.
            </div>
          )}

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <MapPin className="w-3 h-3" />
              <span className="truncate max-w-[160px]">
                {order.deliveryLocation}
              </span>
            </div>

            <div className="flex items-center gap-1 text-xs text-green-700 font-medium">
              {expanded ? (
                <>
                  <span>Less</span>
                  <ChevronUp className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Details</span>
                  <ChevronDown className="w-4 h-4" />
                </>
              )}
            </div>
          </div>
        </div>

        {expanded && (
          <div className="border-t border-gray-100 px-5 pb-5 pt-4 space-y-4">
            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Order Items
              </p>

              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-gray-700">
                    {item.product_name}
                    <span className="text-gray-400 ml-1">×{item.quantity}</span>
                  </span>

                  <span className="font-semibold text-gray-900">
                    KSh {Number(item.total_price || 0).toLocaleString()}
                  </span>
                </div>
              ))}

              <div className="border-t border-gray-200 mt-2 pt-2 space-y-1">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Items subtotal</span>
                  <span>KSh {order.itemsTotal.toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-xs text-gray-500">
                  <span>Delivery fee</span>
                  <span>KSh {order.deliveryFee.toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-sm font-bold text-gray-900 pt-1 border-t border-gray-200">
                  <span>Total paid</span>
                  <span className="text-green-600">
                    KSh {order.totalAmount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReorder}
              className="w-full py-3 border-2 border-green-600 text-green-700 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:bg-green-50"
            >
              <RotateCcw className="w-4 h-4" />
              Re-order
            </button>
          </div>
        )}
      </div>

      {showFeedbackModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <div>
                <h2 className="font-bold text-lg text-gray-900">
                  Review Products
                </h2>
                <p className="text-sm text-gray-500">
                  Rate each product separately.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowFeedbackModal(false)}
                className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {productReviews.map((review) => (
                <div
                  key={String(review.product_id)}
                  className="border rounded-2xl p-4 space-y-3"
                >
                  <p className="font-semibold text-gray-900">
                    {review.product_name}
                  </p>

                  <RatingInput
                    label="Product rating"
                    value={review.rating}
                    onChange={(value) =>
                      updateProductReview(review.product_id, { rating: value })
                    }
                  />

                  <textarea
                    value={review.feedback}
                    onChange={(event) =>
                      updateProductReview(review.product_id, {
                        feedback: event.target.value,
                      })
                    }
                    placeholder="Write feedback for this product optional"
                    rows={3}
                    className="w-full px-4 py-3 border rounded-xl"
                  />
                </div>
              ))}

              <div className="border rounded-2xl p-4">
                <RatingInput
                  label="Rate driver"
                  value={driverRating}
                  onChange={setDriverRating}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => confirmDelivery(true)}
                  disabled={submitting}
                  className="py-3 border rounded-xl font-semibold"
                >
                  Skip
                </button>

                <button
                  type="button"
                  onClick={() => confirmDelivery(false)}
                  disabled={submitting}
                  className="py-3 bg-green-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showIssueModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between p-5 border-b">
              <div>
                <h2 className="font-bold text-lg text-gray-900">
                  Report Delivery Issue
                </h2>
                <p className="text-sm text-gray-500">
                  Tell us what went wrong.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <select
                value={issueType}
                onChange={(event) => setIssueType(event.target.value)}
                className="w-full px-4 py-3 border rounded-xl bg-white"
              >
                <option value="not_received">I did not receive the order</option>
                <option value="damaged_items">Items were damaged</option>
                <option value="wrong_quantity">Wrong quantity delivered</option>
                <option value="wrong_items">Wrong items delivered</option>
                <option value="other">Other</option>
              </select>

              <textarea
                value={issueDescription}
                onChange={(event) => setIssueDescription(event.target.value)}
                placeholder="Describe the issue optional"
                rows={4}
                className="w-full px-4 py-3 border rounded-xl"
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowIssueModal(false)}
                  className="py-3 border rounded-xl font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={reportIssue}
                  disabled={submitting}
                  className="py-3 bg-red-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                  Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function Orders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [loading, setLoading] = useState(true);

  const loadOrders = async () => {
    try {
      setLoading(true);

      const response = await ordersApi.getAll();
      const backendOrders = (response.orders || []).map(formatOrder);

      setOrders(backendOrders);
    } catch (error: any) {
      toast.error(error.message || "Failed to load orders");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const FILTERS: Array<{ label: string; value: "all" | OrderStatus }> = [
    { label: "All", value: "all" },
    { label: "Processing", value: "Processing" },
    { label: "Preparing", value: "Preparing Order" },
    { label: "In Transit", value: "In Transit" },
    { label: "Awaiting Confirmation", value: "Awaiting Confirmation" },
    { label: "Completed", value: "Completed" },
    { label: "Disputes", value: "Delivery Dispute" },
  ];

  const filtered =
    filter === "all"
      ? orders
      : orders.filter((order) => order.status === filter);

  const totalSpend = orders.reduce((sum, order) => sum + order.totalAmount, 0);

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-gradient-to-br from-green-600 to-green-700 text-white px-4 pt-6 pb-8 rounded-b-3xl">
        <button
          type="button"
          onClick={() => navigate("/market")}
          className="flex items-center gap-2 mb-4 text-white/80 hover:text-white"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Back to Market</span>
        </button>

        <h1 className="text-2xl font-bold">My Orders</h1>
        <p className="text-green-100 text-sm mt-1">Track your purchases</p>

        {orders.length > 0 && (
          <div className="grid grid-cols-2 gap-3 mt-5">
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4">
              <p className="text-green-100 text-xs">Total Orders</p>
              <p className="text-2xl font-bold">{orders.length}</p>
            </div>

            <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4">
              <p className="text-green-100 text-xs">Total Spent</p>
              <p className="text-2xl font-bold">
                KSh {totalSpend.toLocaleString()}
              </p>
            </div>
          </div>
        )}
      </div>

      {orders.length > 0 && (
        <div className="px-4 mt-4">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {FILTERS.map((item) => {
              const count =
                item.value === "all"
                  ? orders.length
                  : orders.filter((order) => order.status === item.value)
                      .length;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold ${
                    filter === item.value
                      ? "bg-green-600 text-white shadow-sm"
                      : "bg-white text-gray-600 border border-gray-200"
                  }`}
                >
                  {item.label}

                  {count > 0 && (
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                        filter === item.value
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="px-4 py-4 space-y-3">
        {loading ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-sm mt-4">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Loading orders...</p>
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onOrderUpdated={loadOrders}
            />
          ))
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-sm mt-4">
            <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-10 h-10 text-green-600" />
            </div>

            <h2 className="font-bold text-gray-900 mb-2 text-lg">
              No orders yet
            </h2>

            <p className="text-gray-500 text-sm mb-6">
              Browse the marketplace and place your first order.
            </p>

            <button
              type="button"
              onClick={() => navigate("/market")}
              className="px-6 py-3 bg-green-600 text-white rounded-xl font-semibold"
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-sm mt-4">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No orders match this filter</p>

            <button
              type="button"
              onClick={() => setFilter("all")}
              className="mt-3 text-green-600 font-semibold text-sm"
            >
              Show all orders
            </button>
          </div>
        )}
      </div>
    </div>
  );
}