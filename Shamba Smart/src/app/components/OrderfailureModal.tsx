import { XCircle } from "lucide-react";

interface OrderfailureModalProps {
  open: boolean;
  onClose: () => void;
  message?: string;
}

export default function OrderfailureModal({
  open,
  onClose,
  message = "Your order could not be completed. Please check your wallet balance and try again.",
}: OrderfailureModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 text-center shadow-2xl">
        <XCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />

        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Order Failed
        </h2>

        <p className="text-gray-600 mb-6">{message}</p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}