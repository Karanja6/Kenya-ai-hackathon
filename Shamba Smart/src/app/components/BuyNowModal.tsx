import { X, MapPin, CreditCard, Smartphone, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  price: string;
  image: string;
  seller?: string;
}

interface BuyNowModalProps {
  open: boolean;
  onClose: () => void;
  product: Product | null;
}

const COUNTIES = [
  "Nairobi", "Kiambu", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Meru",
  "Kakamega", "Machakos", "Nyeri", "Eldoret", "Thika", "Malindi", "Kitale",
  "Garissa", "Isiolo", "Marsabit", "Wajir", "Mandera", "Turkana", "West Pokot",
  "Samburu", "Trans Nzoia", "Baringo", "Elgeyo-Marakwet", "Nandi", "Laikipia",
  "Nyandarua", "Kirinyaga", "Murang'a", "Embu", "Tharaka-Nithi", "Meru",
  "Makueni", "Kitui", "Taita-Taveta", "Kwale", "Kilifi", "Lamu", "Tana River",
  "Bungoma", "Busia", "Siaya", "Kisii", "Nyamira", "Migori", "Homa Bay", "Vihiga"
];

const TOWNS: { [key: string]: string[] } = {
  Nairobi: ["Westlands", "CBD", "Karen", "Embakasi", "Kasarani", "Kilimani"],
  Kiambu: ["Thika", "Ruiru", "Kikuyu", "Limuru", "Kiambu Town"],
  Mombasa: ["Nyali", "Likoni", "Kisauni", "Changamwe", "Bamburi"],
  Kisumu: ["Kisumu Central", "Kondele", "Mamboleo", "Milimani"],
  Nakuru: ["Nakuru Town", "Naivasha", "Gilgil", "Molo"],
};

const DROP_SHOPS: { [key: string]: string[] } = {
  Westlands: ["Westlands Mall Pickup", "Sarit Center Pickup", "ABC Place Pickup"],
  CBD: ["Nation Center Pickup", "GPO Pickup", "Railway Station Pickup"],
  Thika: ["Thika Road Mall Pickup", "Nandos Thika Pickup"],
  Ruiru: ["Ruiru Shopping Center Pickup", "Two Rivers Mall Pickup"],
};

export default function BuyNowModal({ open, onClose, product }: BuyNowModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [county, setCounty] = useState("");
  const [town, setTown] = useState("");
  const [dropShop, setDropShop] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "visa" | "points">("mpesa");
  const [mpesaNumber, setMpesaNumber] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  if (!open || !product) return null;

  const pricePerUnit = parseInt(product.price.replace(/[^0-9]/g, "")) || 0;
  const totalPrice = pricePerUnit * quantity;

  const handlePurchase = () => {
    if (!county || !town || !dropShop) {
      toast.error("Please select pickup location");
      return;
    }
    if (paymentMethod === "mpesa" && !mpesaNumber) {
      toast.error("Please enter M-Pesa number");
      return;
    }
    if (paymentMethod === "visa" && !cardNumber) {
      toast.error("Please enter card details");
      return;
    }

    setIsProcessing(true);
    setTimeout(() => {
      toast.success("Purchase successful! Order confirmed.");
      onClose();
      setIsProcessing(false);
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <h3 className="font-bold text-gray-900 text-lg">Complete Purchase</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Product Summary */}
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex gap-3 mb-3">
              <img src={product.image} alt={product.name} className="w-16 h-16 rounded-lg object-cover" />
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">{product.name}</h4>
                <p className="text-sm text-gray-600">{product.seller}</p>
              </div>
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* Price Breakdown */}
          <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
            <div className="flex justify-between mb-2">
              <span className="text-sm text-gray-700">Price per unit:</span>
              <span className="font-semibold text-gray-900">KSh {pricePerUnit}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-700">Total:</span>
              <span className="text-lg font-bold text-green-600">KSh {totalPrice}</span>
            </div>
          </div>

          {/* Location Selection */}
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900 flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Pickup Location
            </h4>

            {/* County */}
            <select
              value={county}
              onChange={(e) => {
                setCounty(e.target.value);
                setTown("");
                setDropShop("");
              }}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
            >
              <option value="">Select County</option>
              {COUNTIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Town */}
            {county && (
              <select
                value={town}
                onChange={(e) => {
                  setTown(e.target.value);
                  setDropShop("");
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
              >
                <option value="">Select Town</option>
                {(TOWNS[county] || []).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            )}

            {/* Drop Shop */}
            {town && (
              <select
                value={dropShop}
                onChange={(e) => setDropShop(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
              >
                <option value="">Select Pickup Point</option>
                {(DROP_SHOPS[town] || ["Main Pickup Point", "Alternative Pickup"]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anything you want the seller to know..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[80px] resize-none"
            />
          </div>

          {/* Payment Method */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Payment Method</h4>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <button
                onClick={() => setPaymentMethod("mpesa")}
                className={`py-2 rounded-lg font-medium transition-colors ${
                  paymentMethod === "mpesa" ? "bg-green-600 text-white" : "bg-gray-100 text-gray-700"
                }`}
              >
                <Smartphone className="w-5 h-5 mx-auto mb-1" />
                <span className="text-xs">M-Pesa</span>
              </button>
              <button
                onClick={() => setPaymentMethod("visa")}
                className={`py-2 rounded-lg font-medium transition-colors ${
                  paymentMethod === "visa" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"
                }`}
              >
                <CreditCard className="w-5 h-5 mx-auto mb-1" />
                <span className="text-xs">Visa</span>
              </button>
              <button
                onClick={() => setPaymentMethod("points")}
                className={`py-2 rounded-lg font-medium transition-colors ${
                  paymentMethod === "points" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700"
                }`}
              >
                <Star className="w-5 h-5 mx-auto mb-1" />
                <span className="text-xs">Points</span>
              </button>
            </div>

            {paymentMethod === "mpesa" && (
              <input
                type="tel"
                value={mpesaNumber}
                onChange={(e) => setMpesaNumber(e.target.value)}
                placeholder="M-Pesa Number (e.g., 0700000000)"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            )}

            {paymentMethod === "visa" && (
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="Card Number"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-200">
          <button
            onClick={handlePurchase}
            disabled={isProcessing}
            className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-medium transition-colors"
          >
            {isProcessing ? "Processing..." : `Pay KSh ${totalPrice}`}
          </button>
        </div>
      </div>
    </div>
  );
}
