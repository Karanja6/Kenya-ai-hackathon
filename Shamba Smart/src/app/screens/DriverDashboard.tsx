import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Newspaper,
  Package,
  Phone,
  Plus,
  Send,
  Smartphone,
  Star,
  Truck,
  User,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ordersApi, authApi, walletApi } from "../utils/api";
import PaymentPopupModal from "../components/PaymentPopupModal";

type DriverTab = "pickups" | "picked" | "maps" | "pay" | "profile";
type TopPanel = "chats" | "alerts" | "news" | null;

interface DriverOrder {
  id: number;
  delivery_location: string;
  county?: string;
  town?: string;
  phone_number?: string;
  total_amount: number;
  delivery_fee: number;
  driver_paid?: boolean;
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
  delivery_request_status?: string;
  driver_name?: string;
  driver_phone?: string;
  created_at: string;
  items: any[];
}

function formatStatus(value?: string) {
  return String(value || "not_set")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function openMaps(location: string) {
  const query = encodeURIComponent(location || "Kenya");
  window.open(
    `https://www.google.com/maps/search/?api=1&query=${query}`,
    "_blank"
  );
}

export default function DriverDashboard() {
  const [activeTab, setActiveTab] = useState<DriverTab>("pickups");
  const [topPanel, setTopPanel] = useState<TopPanel>(null);
  const [orders, setOrders] = useState<DriverOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [profile, setProfile] = useState<any>(null);
  const [showEditProfile, setShowEditProfile] = useState(false);

  const [showWalletPanel, setShowWalletPanel] = useState(false);
  const [walletAction, setWalletAction] = useState<"deposit" | "withdraw">(
    "deposit"
  );
  const [walletAmount, setWalletAmount] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isWalletProcessing, setIsWalletProcessing] = useState(false);

  const [editProfile, setEditProfile] = useState({
    fullName: "",
    contact: "",
    vehicleType: "",
    vehicleRegistration: "",
    mpesaNumber: "",
  });

  const loadDriverData = async () => {
    try {
      setLoading(true);

      try {
        const me = await authApi.me();
        const user = me.user;

        setProfile(user);
        setEditProfile({
          fullName: user.fullName || user.full_name || "",
          contact: user.contact || "",
          vehicleType: user.vehicle_type || user.vehicleType || "",
          vehicleRegistration:
            user.vehicle_registration || user.vehicleRegistration || "",
          mpesaNumber: user.mpesa_number || user.mpesaNumber || user.contact || "",
        });
      } catch {
        const saved = JSON.parse(localStorage.getItem("userProfile") || "null");

        setProfile(saved);
        setEditProfile({
          fullName: saved?.fullName || saved?.full_name || "",
          contact: saved?.contact || "",
          vehicleType: saved?.vehicleType || "",
          vehicleRegistration: saved?.vehicleRegistration || "",
          mpesaNumber: saved?.mpesaNumber || saved?.contact || "",
        });
      }

      const ordersResponse = await ordersApi.getDeliveryOrders();
      setOrders(ordersResponse.orders || []);

      const walletResponse = await walletApi.get();
      setWalletBalance(Number(walletResponse.wallet?.balance || 0));
    } catch (error: any) {
      toast.error(error.message || "Failed to load driver dashboard");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDriverData();
  }, []);

  const availableOrders = orders.filter(
    (order) =>
      order.delivery_request_status === "pending" &&
      order.status === "in_transit"
  );

  const pickedOrders = orders.filter((order) =>
    ["in_transit", "out_for_delivery", "delivered_pending_confirmation"].includes(
      order.status
    )
  );

  const completedOrders = orders.filter((order) => order.status === "completed");

  const unpaidCompletedOrders = completedOrders.filter(
    (order) => order.driver_paid !== true
  );

  const mapOrders = orders.filter((order) =>
    ["in_transit", "out_for_delivery", "delivered_pending_confirmation"].includes(
      order.status
    )
  );

  const totalEarnings = useMemo(
    () =>
      unpaidCompletedOrders.reduce(
        (sum, order) => sum + Number(order.delivery_fee || 0),
        0
      ),
    [unpaidCompletedOrders]
  );

  const driverRating = Number(profile?.driver_rating || profile?.rating || 5.0);

  const acceptOrder = async (orderId: number) => {
    try {
      setUpdatingId(orderId);
      await ordersApi.acceptDelivery(orderId);
      toast.success("Order picked successfully");
      await loadDriverData();
      setActiveTab("picked");
    } catch (error: any) {
      toast.error(error.message || "Failed to pick order");
    } finally {
      setUpdatingId(null);
    }
  };

  const startDelivery = async (orderId: number) => {
    try {
      setUpdatingId(orderId);
      await ordersApi.updateStatus(orderId, "out_for_delivery");
      toast.success("Delivery started");
      await loadDriverData();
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
      toast.success("Goods arrived. Waiting for buyer confirmation.");
      await loadDriverData();
    } catch (error: any) {
      toast.error(error.message || "Failed to confirm arrival");
    } finally {
      setUpdatingId(null);
    }
  };

  const withdrawEarningsToWallet = async () => {
    if (totalEarnings <= 0) {
      toast.error("No unpaid completed delivery earnings");
      return;
    }

    try {
      const response = await walletApi.driverPayout();

      setWalletBalance(Number(response.wallet?.balance || 0));

      toast.success(
        `KSh ${Number(response.amount || 0).toLocaleString()} added to wallet`
      );

      await loadDriverData();
    } catch (error: any) {
      toast.error(error.message || "Failed to add earnings to wallet");
    }
  };

  const openWalletPayment = () => {
    const value = Number(walletAmount);

    if (!value || value <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    if (walletAction === "withdraw" && value > walletBalance) {
      toast.error("Insufficient wallet balance");
      return;
    }

    setShowPaymentModal(true);
  };

  const handleWalletTransaction = async () => {
    const value = Number(walletAmount);

    try {
      setIsWalletProcessing(true);

      const response =
        walletAction === "deposit"
          ? await walletApi.topUp(value)
          : await walletApi.withdraw(value);

      setWalletBalance(Number(response.wallet?.balance || 0));
      setWalletAmount("");
      setShowPaymentModal(false);

      toast.success(
        walletAction === "deposit"
          ? "Deposit successful"
          : "Withdrawal request sent"
      );
    } catch (error: any) {
      toast.error(error.message || "Wallet transaction failed");
    } finally {
      setIsWalletProcessing(false);
    }
  };

  const saveProfileLocally = () => {
    const updated = {
      ...(profile || {}),
      fullName: editProfile.fullName,
      contact: editProfile.contact,
      vehicleType: editProfile.vehicleType,
      vehicleRegistration: editProfile.vehicleRegistration,
      mpesaNumber: editProfile.mpesaNumber,
      rating: driverRating,
    };

    setProfile(updated);
    setShowEditProfile(false);
    toast.success("Driver profile updated");
  };

  const renderOrderCard = (order: DriverOrder, mode: "available" | "picked") => (
    <div
      key={order.id}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-gray-900">ORD-{order.id}</h3>
          <p className="text-xs text-gray-500">
            {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
          {formatStatus(order.status)}
        </span>
      </div>

      <div className="bg-gray-50 rounded-xl p-4 space-y-2">
        <p className="font-semibold text-gray-900">Items</p>

        {(order.items || []).map((item) => (
          <div key={item.id} className="flex justify-between text-sm">
            <span>
              {item.product_name} ×{item.quantity}
            </span>
            <span>KSh {Number(item.total_price || 0).toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-start gap-2 text-gray-700">
          <MapPin className="w-4 h-4 text-green-600 mt-0.5" />
          <span>{order.delivery_location || "No delivery location"}</span>
        </div>

        {order.phone_number && (
          <a
            href={`tel:${order.phone_number}`}
            className="flex items-center gap-2 text-green-700 font-medium"
          >
            <Phone className="w-4 h-4" />
            {order.phone_number}
          </a>
        )}

        <p className="font-semibold text-green-700">
          Delivery Fee: KSh {Number(order.delivery_fee || 0).toLocaleString()}
        </p>
      </div>

      <button
        type="button"
        onClick={() => openMaps(order.delivery_location)}
        className="w-full py-3 border-2 border-green-600 text-green-700 rounded-xl font-semibold flex items-center justify-center gap-2"
      >
        <Navigation className="w-5 h-5" />
        Open Map
      </button>

      {mode === "available" && (
        <button
          type="button"
          onClick={() => acceptOrder(order.id)}
          disabled={updatingId === order.id}
          className="w-full py-3 bg-green-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
        >
          {updatingId === order.id ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Package className="w-5 h-5" />
          )}
          Pick This Order
        </button>
      )}

      {mode === "picked" && order.status === "in_transit" && (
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

      {mode === "picked" && order.status === "out_for_delivery" && (
        <button
          type="button"
          onClick={() => confirmGoodsArrived(order.id)}
          disabled={updatingId === order.id}
          className="w-full py-3 bg-purple-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
        >
          {updatingId === order.id ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <CheckCircle2 className="w-5 h-5" />
          )}
          Confirm Goods Arrived
        </button>
      )}

      {order.status === "delivered_pending_confirmation" && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm text-yellow-700 font-medium">
          Waiting for buyer confirmation.
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-200 flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-gray-50 pb-24 relative overflow-hidden">
        <div className="bg-gradient-to-br from-green-600 to-green-700 text-white px-4 pt-6 pb-7 rounded-b-3xl">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold truncate">
                Hello{" "}
                {(profile?.fullName || profile?.full_name || "Driver")
                  .split(" ")[0]}{" "}
                👋
              </h1>

              <div className="flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-full w-fit mt-2">
                <Star className="w-4 h-4 fill-yellow-300 text-yellow-300" />
                <span className="font-semibold text-sm">
                  {driverRating.toFixed(1)} Rating
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <TopIcon
                label="Chats"
                icon={<MessageCircle className="w-4 h-4" />}
                onClick={() => setTopPanel("chats")}
              />
              <TopIcon
                label="Alerts"
                icon={<Bell className="w-4 h-4" />}
                onClick={() => setTopPanel("alerts")}
              />
              <TopIcon
                label="News"
                icon={<Newspaper className="w-4 h-4" />}
                onClick={() => setTopPanel("news")}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <SummaryCard label="Pickups" value={availableOrders.length} />
            <SummaryCard label="Picked" value={pickedOrders.length} />
            <SummaryCard
              label="Wallet"
              value={`KSh ${walletBalance.toLocaleString()}`}
            />
          </div>
        </div>

        <div className="px-4 py-5 space-y-4">
          {loading ? (
            <div className="bg-white rounded-2xl p-10 text-center">
              <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
              <p className="text-gray-500">Loading driver app...</p>
            </div>
          ) : activeTab === "pickups" ? (
            availableOrders.length > 0 ? (
              availableOrders.map((order) => renderOrderCard(order, "available"))
            ) : (
              <EmptyState text="No pickup requests available." />
            )
          ) : activeTab === "picked" ? (
            pickedOrders.length > 0 ? (
              pickedOrders.map((order) => renderOrderCard(order, "picked"))
            ) : (
              <EmptyState text="No picked orders yet." />
            )
          ) : activeTab === "maps" ? (
            <div className="space-y-4">
              {mapOrders.length > 0 ? (
                mapOrders.map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => openMaps(order.delivery_location)}
                    className="w-full bg-white rounded-2xl p-5 border shadow-sm text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                        <Navigation className="w-6 h-6 text-green-600" />
                      </div>

                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900">ORD-{order.id}</h3>
                        <p className="text-sm text-gray-600">
                          {order.delivery_location || "No location"}
                        </p>
                        <p className="text-xs text-green-700 font-semibold">
                          Open route map
                        </p>
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <EmptyState text="No active routes to show on map." />
              )}
            </div>
          ) : activeTab === "pay" ? (
            showWalletPanel ? (
              <WalletPanel
                walletBalance={walletBalance}
                walletAction={walletAction}
                setWalletAction={setWalletAction}
                walletAmount={walletAmount}
                setWalletAmount={setWalletAmount}
                onBack={() => setShowWalletPanel(false)}
                onSubmit={openWalletPayment}
              />
            ) : (
              <div className="bg-white rounded-2xl p-5 border shadow-sm space-y-4">
                <div className="bg-green-600 text-white rounded-2xl p-5">
                  <Wallet className="w-8 h-8 mb-3" />
                  <p className="text-green-100">Wallet Balance</p>

                  <h2 className="text-3xl font-bold">
                    KSh {walletBalance.toLocaleString()}
                  </h2>
                </div>

                <div className="bg-green-50 rounded-xl p-4 border border-green-100">
                  <p className="text-sm text-green-700">
                    Unpaid Completed Delivery Earnings
                  </p>

                  <p className="text-2xl font-bold text-green-700">
                    KSh {totalEarnings.toLocaleString()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={withdrawEarningsToWallet}
                  disabled={totalEarnings <= 0}
                  className="w-full py-3 bg-green-600 disabled:bg-gray-300 text-white rounded-xl font-semibold"
                >
                  {totalEarnings > 0
                    ? "Add Earnings to Wallet"
                    : "No Unpaid Earnings"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowWalletPanel(true)}
                  className="w-full py-3 border-2 border-green-600 text-green-700 rounded-xl font-semibold flex items-center justify-center gap-2"
                >
                  <Wallet className="w-5 h-5" />
                  Deposit to Wallet or Withdraw to M-Pesa/Card
                </button>
              </div>
            )
          ) : (
            <div className="bg-white rounded-2xl p-5 border shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                  <User className="w-8 h-8 text-green-600" />
                </div>

                <div className="flex-1">
                  <h2 className="font-bold text-gray-900 text-lg">
                    {profile?.fullName || profile?.full_name || "Driver"}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {profile?.farmerId || profile?.farmer_id || "Driver Account"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowEditProfile(true)}
                  className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center"
                >
                  <Edit3 className="w-5 h-5 text-green-600" />
                </button>
              </div>

              <InfoRow label="Phone" value={profile?.contact || "Not set"} />
              <InfoRow label="Vehicle Type" value={profile?.vehicleType || "Not set"} />
              <InfoRow
                label="Vehicle Registration"
                value={profile?.vehicleRegistration || "Not set"}
              />
              <InfoRow label="M-Pesa Number" value={profile?.mpesaNumber || "Not set"} />
              <InfoRow label="Completed Orders" value={String(completedOrders.length)} />
              <InfoRow label="Rating" value={`${driverRating.toFixed(1)} ⭐`} />

              <button
                type="button"
                onClick={loadDriverData}
                className="w-full py-3 bg-green-600 text-white rounded-xl font-semibold"
              >
                Refresh Profile
              </button>
            </div>
          )}
        </div>

        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white border-t border-gray-200 px-3 py-2 grid grid-cols-5 gap-1 z-40">
          {[
            { key: "pickups", label: "Pickups", icon: Package },
            { key: "picked", label: "Picked", icon: Truck },
            { key: "maps", label: "Maps", icon: Navigation },
            { key: "pay", label: "Pay", icon: Wallet },
            { key: "profile", label: "Profile", icon: User },
          ].map((tab: any) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  if (tab.key !== "pay") setShowWalletPanel(false);
                }}
                className={`py-2 rounded-xl flex flex-col items-center gap-1 text-xs font-semibold ${
                  activeTab === tab.key
                    ? "bg-green-600 text-white"
                    : "text-gray-500"
                }`}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {topPanel && (
          <Panel
            topPanel={topPanel}
            setTopPanel={setTopPanel}
            availableOrders={availableOrders.length}
          />
        )}

        {showEditProfile && (
          <EditProfileModal
            editProfile={editProfile}
            setEditProfile={setEditProfile}
            onClose={() => setShowEditProfile(false)}
            onSave={saveProfileLocally}
          />
        )}

        <PaymentPopupModal
          open={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          title={
            walletAction === "deposit"
              ? "Deposit to Driver Wallet"
              : "Withdraw from Driver Wallet"
          }
          amount={Number(walletAmount) || 0}
          mode={walletAction}
          showPoints={false}
          isProcessing={isWalletProcessing}
          onSuccess={handleWalletTransaction}
        />
      </div>
    </div>
  );
}

function WalletPanel({
  walletBalance,
  walletAction,
  setWalletAction,
  walletAmount,
  setWalletAmount,
  onBack,
  onSubmit,
}: {
  walletBalance: number;
  walletAction: "deposit" | "withdraw";
  setWalletAction: (action: "deposit" | "withdraw") => void;
  walletAmount: string;
  setWalletAmount: (amount: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 border shadow-sm space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="text-green-700 font-semibold"
      >
        ← Back to Pay
      </button>

      <div className="bg-green-600 text-white rounded-2xl p-5">
        <Wallet className="w-8 h-8 mb-3" />
        <p className="text-green-100">Wallet Balance</p>
        <h2 className="text-3xl font-bold">KSh {walletBalance.toLocaleString()}</h2>
      </div>

      <div className="bg-white rounded-2xl p-1 shadow-sm border grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setWalletAction("deposit")}
          className={`py-3 rounded-xl font-semibold flex items-center justify-center gap-2 ${
            walletAction === "deposit"
              ? "bg-green-600 text-white"
              : "text-gray-600"
          }`}
        >
          <Plus className="w-5 h-5" />
          Deposit
        </button>

        <button
          type="button"
          onClick={() => setWalletAction("withdraw")}
          className={`py-3 rounded-xl font-semibold flex items-center justify-center gap-2 ${
            walletAction === "withdraw"
              ? "bg-blue-600 text-white"
              : "text-gray-600"
          }`}
        >
          <Send className="w-5 h-5" />
          Withdraw
        </button>
      </div>

      <div className="bg-gray-50 rounded-2xl p-4 border space-y-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center ${
              walletAction === "deposit" ? "bg-green-100" : "bg-blue-100"
            }`}
          >
            {walletAction === "deposit" ? (
              <Smartphone className="w-6 h-6 text-green-600" />
            ) : (
              <Send className="w-6 h-6 text-blue-600" />
            )}
          </div>

          <div>
            <h3 className="font-bold text-gray-900">
              {walletAction === "deposit"
                ? "Deposit to Wallet"
                : "Withdraw from Wallet"}
            </h3>
            <p className="text-sm text-gray-600">
              {walletAction === "deposit"
                ? "Add money to your driver wallet"
                : "Send money from wallet to M-Pesa/card"}
            </p>
          </div>
        </div>

        <input
          type="number"
          value={walletAmount}
          onChange={(e) => setWalletAmount(e.target.value)}
          placeholder={
            walletAction === "deposit"
              ? "Enter amount to deposit"
              : "Enter amount to withdraw"
          }
          className="w-full px-4 py-3 border rounded-xl"
        />

        <button
          type="button"
          onClick={onSubmit}
          className={`w-full py-3 text-white rounded-xl font-semibold flex items-center justify-center gap-2 ${
            walletAction === "deposit" ? "bg-green-600" : "bg-blue-600"
          }`}
        >
          {walletAction === "deposit" ? (
            <Plus className="w-5 h-5" />
          ) : (
            <Send className="w-5 h-5" />
          )}
          {walletAction === "deposit"
            ? "Deposit to Wallet"
            : "Withdraw from Wallet"}
        </button>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white/15 rounded-2xl p-3">
      <p className="text-xs text-green-100">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </div>
  );
}

function TopIcon({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-11 h-11 rounded-2xl bg-white/15 flex flex-col items-center justify-center gap-0.5"
      title={label}
    >
      {icon}
      <span className="text-[9px] font-semibold leading-none">{label}</span>
    </button>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="text-center bg-white rounded-2xl p-10 border border-gray-100">
      <Package className="w-14 h-14 text-gray-300 mx-auto mb-3" />
      <p className="text-gray-500">{text}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b pb-2 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-semibold text-gray-900 text-right">{value}</span>
    </div>
  );
}

function Panel({
  topPanel,
  setTopPanel,
  availableOrders,
}: {
  topPanel: TopPanel;
  setTopPanel: (panel: TopPanel) => void;
  availableOrders: number;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-[430px] max-h-[80vh] overflow-y-auto">
        <div className="p-5 border-b flex items-center justify-between">
          <h2 className="font-bold text-lg">
            {topPanel === "chats"
              ? "Farmer & Driver Chats"
              : topPanel === "alerts"
              ? "Driver Alerts"
              : "Driver News"}
          </h2>

          <button
            type="button"
            onClick={() => setTopPanel(null)}
            className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {topPanel === "chats" && (
            <>
              <MiniCard
                icon={<MessageCircle className="w-5 h-5 text-green-600" />}
                title="Farmer Chat"
                text="Chat with farmers about pickup location and delivery details."
              />
              <MiniCard
                icon={<Truck className="w-5 h-5 text-blue-600" />}
                title="Driver Support"
                text="Chat with other drivers or support about active deliveries."
              />
            </>
          )}

          {topPanel === "alerts" && (
            <>
              <MiniCard
                icon={<Bell className="w-5 h-5 text-yellow-600" />}
                title="Pickup Reminder"
                text={`${availableOrders} order(s) waiting to be picked.`}
              />
              <MiniCard
                icon={<Clock className="w-5 h-5 text-purple-600" />}
                title="Pending Confirmation"
                text="Orders marked as arrived are waiting for buyer confirmation."
              />
            </>
          )}

          {topPanel === "news" && (
            <>
              <MiniCard
                icon={<Newspaper className="w-5 h-5 text-green-600" />}
                title="Driver Tip"
                text="Confirm goods arrival only after handing over the order."
              />
              <MiniCard
                icon={<Navigation className="w-5 h-5 text-blue-600" />}
                title="Route Update"
                text="Use Maps before starting delivery to avoid delays."
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MiniCard({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="bg-gray-50 rounded-2xl p-4 border flex gap-3">
      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
        {icon}
      </div>
      <div>
        <h3 className="font-bold text-gray-900">{title}</h3>
        <p className="text-sm text-gray-600">{text}</p>
      </div>
    </div>
  );
}

function EditProfileModal({
  editProfile,
  setEditProfile,
  onClose,
  onSave,
}: {
  editProfile: any;
  setEditProfile: React.Dispatch<React.SetStateAction<any>>;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-[430px]">
        <div className="p-5 border-b flex items-center justify-between">
          <h2 className="font-bold text-lg">Edit Driver Information</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <Input
            label="Full Name"
            value={editProfile.fullName}
            onChange={(value) =>
              setEditProfile((prev: any) => ({ ...prev, fullName: value }))
            }
          />

          <Input
            label="Phone Number"
            value={editProfile.contact}
            onChange={(value) =>
              setEditProfile((prev: any) => ({ ...prev, contact: value }))
            }
          />

          <Input
            label="Vehicle Type"
            value={editProfile.vehicleType}
            placeholder="e.g. Motorbike, Pickup, Lorry"
            onChange={(value) =>
              setEditProfile((prev: any) => ({ ...prev, vehicleType: value }))
            }
          />

          <Input
            label="Vehicle Registration"
            value={editProfile.vehicleRegistration}
            placeholder="e.g. KDA 123A"
            onChange={(value) =>
              setEditProfile((prev: any) => ({
                ...prev,
                vehicleRegistration: value,
              }))
            }
          />

          <Input
            label="M-Pesa Number"
            value={editProfile.mpesaNumber}
            onChange={(value) =>
              setEditProfile((prev: any) => ({ ...prev, mpesaNumber: value }))
            }
          />

          <button
            type="button"
            onClick={onSave}
            className="w-full py-3 bg-green-600 text-white rounded-xl font-semibold"
          >
            Save Driver Info
          </button>
        </div>
      </div>
    </div>
  );
}

function Input({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-3 border rounded-xl"
      />
    </div>
  );
}