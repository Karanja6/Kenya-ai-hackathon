import { MessageCircle, Phone, User, MapPin } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ReusableModal from "./ReusableModal";
import { cleanDigits, isValidPhoneNumber } from "../utils/validation";

interface Product {
  id: string;
  name: string;
  price: string;
  location: string;
  image: string;
  seller?: string;
  quantity?: string;
}

interface ContactSellerModalProps {
  open: boolean;
  onClose: () => void;
  product: Product | null;
}

export default function ContactSellerModal({
  open,
  onClose,
  product,
}: ContactSellerModalProps) {
  const [message, setMessage] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isSending, setIsSending] = useState(false);

  const resetForm = () => {
    setMessage("");
    setPhoneNumber("");
  };

  const handleSendMessage = () => {
    if (!isValidPhoneNumber(phoneNumber)) {
      toast.error("Phone number must be exactly 10 digits");
      return;
    }

    if (!message.trim()) {
      toast.error("Please enter your message");
      return;
    }

    setIsSending(true);

    setTimeout(() => {
      toast.success("Message sent! The seller will contact you soon.");
      setIsSending(false);
      resetForm();
      onClose();
    }, 1500);
  };

  if (!product) return null;

  return (
    <ReusableModal
      open={open}
      onClose={onClose}
      title="Contact Seller"
      icon={<MessageCircle className="w-6 h-6 text-green-600" />}
      footer={
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleSendMessage}
            disabled={isSending || !message || !isValidPhoneNumber(phoneNumber)}
            className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-medium"
          >
            {isSending ? "Sending..." : "Send Message"}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      }
    >
      <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
        <div className="flex gap-3">
          <img
            src={product.image}
            alt={product.name}
            className="w-20 h-20 rounded-lg object-cover"
          />

          <div className="flex-1">
            <h4 className="font-semibold text-gray-900 mb-1">{product.name}</h4>
            <p className="text-green-600 font-bold mb-1">{product.price}</p>

            {product.seller && (
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <User className="w-4 h-4" />
                <span>{product.seller}</span>
              </div>
            )}

            {product.quantity && (
              <p className="text-sm text-green-600 font-medium">
                {product.quantity}
              </p>
            )}

            <div className="flex items-center gap-1 text-sm text-gray-600">
              <MapPin className="w-4 h-4" />
              <span>{product.location}</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <Phone className="w-4 h-4 inline mr-1" />
          Your Phone Number *
        </label>
        <input
          type="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(cleanDigits(e.target.value, 10))}
          placeholder="e.g. 0712345678"
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
        />
        <p className="text-xs text-gray-500 mt-1">
          Phone number must be exactly 10 digits
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <MessageCircle className="w-4 h-4 inline mr-1" />
          Your Message *
        </label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Hi, I'm interested in your produce. Can we discuss the details?"
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[100px] resize-none"
        />
      </div>

      <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
        <p className="text-sm text-blue-800">
          Your message and contact details will be sent to the seller. They will
          reach out to you to discuss pricing, delivery, and payment.
        </p>
      </div>
    </ReusableModal>
  );
}