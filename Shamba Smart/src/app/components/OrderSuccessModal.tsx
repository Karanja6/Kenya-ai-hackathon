import { CheckCircle } from "lucide-react";

interface OrderSuccessModalProps {
  open: boolean;
  onClose: () => void;
}

export default function OrderSuccessModal({
  open,
  onClose,
}: OrderSuccessModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 text-center shadow-2xl">
        <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />

        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Order Successful
        </h2>

        <p className="text-gray-600 mb-6">
          Your order has been placed and payment has been completed.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 bg-green-600 text-white rounded-xl font-semibold"
        >
          View Orders
        </button>
      </div>
    </div>
  );
}