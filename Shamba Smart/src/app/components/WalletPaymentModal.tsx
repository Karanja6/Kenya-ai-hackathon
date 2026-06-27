import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { toast } from "sonner";
import ReusableModal from "./ReusableModal";
import { walletApi } from "../utils/api";

interface WalletPaymentModalProps {
  open: boolean;
  onClose: () => void;
  amount: number;
  onSuccess: () => void | Promise<void>;
}

export default function WalletPaymentModal({
  open,
  onClose,
  amount,
  onSuccess,
}: WalletPaymentModalProps) {
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);

  const remainingBalance = walletBalance - amount;
  const hasEnoughBalance = walletBalance >= amount;

  const loadWallet = async () => {
    try {
      setLoading(true);

      const response = await walletApi.get();
      setWalletBalance(Number(response.wallet?.balance || 0));
    } catch (error: any) {
      toast.error(error.message || "Failed to load wallet");
      setWalletBalance(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadWallet();
    }
  }, [open]);

  const handlePay = async () => {
    if (!hasEnoughBalance) {
      toast.error("Insufficient wallet balance");
      return;
    }

    try {
      setPaying(true);

      const response = await walletApi.pay(amount);
      setWalletBalance(Number(response.wallet?.balance || remainingBalance));

      toast.success("Payment successful");

      await onSuccess();
    } catch (error: any) {
      toast.error(error.message || "Payment failed");
    } finally {
      setPaying(false);
    }
  };

  return (
    <ReusableModal
      open={open}
      onClose={onClose}
      title="Wallet Payment"
      subtitle="Pay directly using your wallet balance"
      icon={<Wallet className="w-5 h-5 text-green-600" />}
      footer={
        <div className="space-y-3">
          {!hasEnoughBalance && (
            <button
              type="button"
              onClick={() => {
                onClose();
                window.location.href = "/wallet";
              }}
              className="w-full py-3 border-2 border-green-600 text-green-600 rounded-xl font-semibold hover:bg-green-50 transition-colors"
            >
              Top Up Wallet
            </button>
          )}

          <button
            type="button"
            onClick={handlePay}
            disabled={!hasEnoughBalance || loading || paying}
            className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-semibold transition-colors"
          >
            {paying ? "Processing..." : "Confirm Payment"}
          </button>
        </div>
      }
    >
      <div className="bg-green-50 rounded-2xl p-5 text-center border border-green-200">
        <Wallet className="w-10 h-10 text-green-600 mx-auto mb-3" />

        <p className="text-gray-600 text-sm mb-1">
          Available Wallet Balance
        </p>

        <h2 className="text-3xl font-bold text-green-600">
          {loading ? "Loading..." : `KSh ${walletBalance.toLocaleString()}`}
        </h2>
      </div>

      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Amount to Pay</span>

          <span className="font-bold text-gray-900">
            KSh {amount.toLocaleString()}
          </span>
        </div>

        <div className="border-t pt-3 flex items-center justify-between">
          <span className="text-gray-600">Remaining Balance</span>

          <span
            className={`font-bold ${
              remainingBalance < 0 ? "text-red-500" : "text-green-600"
            }`}
          >
            KSh {remainingBalance.toLocaleString()}
          </span>
        </div>
      </div>

      {!hasEnoughBalance && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-sm text-red-600 font-medium">
            Your wallet balance is insufficient.
          </p>

          <p className="text-xs text-red-500 mt-1">
            Please top up your wallet to continue.
          </p>
        </div>
      )}
    </ReusableModal>
  );
}