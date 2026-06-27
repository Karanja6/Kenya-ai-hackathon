import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Wallet as WalletIcon,
  Plus,
  Send,
  Smartphone,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import PaymentPopupModal from "../components/PaymentPopupModal";
import { walletApi } from "../utils/api";

export default function DriverWallet() {
  const navigate = useNavigate();

  const [balance, setBalance] = useState(0);
  const [activeAction, setActiveAction] = useState<"deposit" | "withdraw">(
    "deposit"
  );
  const [amount, setAmount] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const loadWallet = async () => {
    try {
      const response = await walletApi.get();
      setBalance(Number(response.wallet?.balance || 0));
    } catch (error: any) {
      toast.error(error.message || "Failed to load wallet");
      setBalance(0);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const openWalletModal = () => {
    const value = Number(amount);

    if (!value || value <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    if (activeAction === "withdraw" && value > balance) {
      toast.error("Insufficient wallet balance");
      return;
    }

    setShowPaymentModal(true);
  };

  const handleWalletTransaction = async () => {
    const value = Number(amount);

    try {
      setIsProcessing(true);

      const response =
        activeAction === "deposit"
          ? await walletApi.topUp(value)
          : await walletApi.withdraw(value);

      setBalance(Number(response.wallet?.balance || 0));

      toast.success(
        activeAction === "deposit"
          ? "Deposit successful. Wallet updated!"
          : "Withdrawal request sent successfully!"
      );

      setAmount("");
      setShowPaymentModal(false);
    } catch (error: any) {
      toast.error(error.message || "Wallet transaction failed");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-200 flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-gray-50 pb-6">
        <div className="bg-white px-4 py-5 border-b">
          <button
            type="button"
            onClick={() => navigate("/driver")}
            className="flex items-center gap-2 text-gray-700 mb-3"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Driver Dashboard
          </button>

          <h1 className="text-2xl font-bold text-gray-900">Driver Wallet</h1>
          <p className="text-gray-600">
            Deposit or withdraw using M-Pesa/card
          </p>
        </div>

        <div className="px-4 py-6 space-y-4">
          <div className="bg-green-600 text-white rounded-3xl p-6 shadow-sm">
            <WalletIcon className="w-10 h-10 mb-4" />
            <p className="text-green-100">Available Balance</p>
            <h2 className="text-3xl font-bold">
              KSh {balance.toLocaleString()}
            </h2>
          </div>

          <div className="bg-white rounded-2xl p-1 shadow-sm border border-gray-100 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setActiveAction("deposit")}
              className={`py-3 rounded-xl font-semibold flex items-center justify-center gap-2 ${
                activeAction === "deposit"
                  ? "bg-green-600 text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Plus className="w-5 h-5" />
              Deposit
            </button>

            <button
              type="button"
              onClick={() => setActiveAction("withdraw")}
              className={`py-3 rounded-xl font-semibold flex items-center justify-center gap-2 ${
                activeAction === "withdraw"
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Send className="w-5 h-5" />
              Withdraw
            </button>
          </div>

          <div className="bg-white rounded-2xl p-5 border shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                  activeAction === "deposit" ? "bg-green-100" : "bg-blue-100"
                }`}
              >
                {activeAction === "deposit" ? (
                  <Smartphone className="w-6 h-6 text-green-600" />
                ) : (
                  <Send className="w-6 h-6 text-blue-600" />
                )}
              </div>

              <div>
                <h3 className="font-bold text-gray-900">
                  {activeAction === "deposit"
                    ? "Deposit to Driver Wallet"
                    : "Withdraw from Driver Wallet"}
                </h3>
                <p className="text-sm text-gray-600">
                  {activeAction === "deposit"
                    ? "Add money to your driver wallet"
                    : "Send money from wallet to M-Pesa/card"}
                </p>
              </div>
            </div>

            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={
                activeAction === "deposit"
                  ? "Enter amount to deposit"
                  : "Enter amount to withdraw"
              }
              className="w-full px-4 py-3 border rounded-xl"
            />

            <button
              type="button"
              onClick={openWalletModal}
              className={`w-full py-3 text-white rounded-xl font-semibold flex items-center justify-center gap-2 ${
                activeAction === "deposit"
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {activeAction === "deposit" ? (
                <Plus className="w-5 h-5" />
              ) : (
                <Send className="w-5 h-5" />
              )}
              {activeAction === "deposit"
                ? "Deposit to Wallet"
                : "Withdraw from Wallet"}
            </button>
          </div>
        </div>

        <PaymentPopupModal
          open={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          title={
            activeAction === "deposit"
              ? "Deposit to Driver Wallet"
              : "Withdraw from Driver Wallet"
          }
          amount={Number(amount) || 0}
          mode={activeAction}
          showPoints={false}
          isProcessing={isProcessing}
          onSuccess={handleWalletTransaction}
        />
      </div>
    </div>
  );
}