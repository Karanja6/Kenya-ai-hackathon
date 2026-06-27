import {
  X,
  MapPin,
  ShoppingCart,
  User,
  Package,
  Star,
  MessageCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { marketApi } from "../utils/api";

interface Product {
  id: string;
  name: string;
  category: "buy" | "sell";
  price: string;
  priceValue: number;
  location: string;
  image: string;
  seller?: string;
  quantity?: string;
  rating?: number;
  ratingCount?: number;
  feedback?: number;
  quantitySold?: string;
}

interface ProductFeedback {
  id: string | number;
  feedback_text: string;
  product_rating?: number;
  seller_rating?: number;
  driver_rating?: number;
  buyer_name?: string;
  created_at?: string;
}

interface ProductDetailsModalProps {
  open: boolean;
  onClose: () => void;
  product: Product | null;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
}

function getAvailableQuantity(quantity?: string) {
  return Number(String(quantity || "0").replace(/[^0-9]/g, ""));
}

function formatDate(date?: string) {
  if (!date) return "";
  return new Date(date).toLocaleDateString();
}
function maskBuyerName(name?: string) {
  if (!name) return "Anonymous";

  const first = name.trim().split(" ")[0];

  if (first.length < 3) {
    return first + "***";
  }

  return `${first[0]}***${first[first.length - 1]}`;
}
export default function ProductDetailsModal({
  open,
  onClose,
  product,
  onAddToCart,
  onBuyNow,
}: ProductDetailsModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [feedbacks, setFeedbacks] = useState<ProductFeedback[]>([]);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(false);

  const availableQty = getAvailableQuantity(product?.quantity);
  const outOfStock = availableQty <= 0;

  useEffect(() => {
    const loadFeedbacks = async () => {
      if (!open || !product?.id) return;

      try {
        setLoadingFeedbacks(true);
        const response = await marketApi.getProductFeedbacks(product.id);
        setFeedbacks(response.feedbacks || []);
      } catch {
        setFeedbacks([]);
      } finally {
        setLoadingFeedbacks(false);
      }
    };

    loadFeedbacks();
  }, [open, product?.id]);

  if (!open || !product) return null;

  const totalPrice = product.priceValue * quantity;

  const handleAddToCart = () => {
    if (outOfStock) {
      toast.error("This product is out of stock");
      return;
    }

    if (quantity < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }

    if (quantity > availableQty) {
      toast.error(`Only ${availableQty} available`);
      return;
    }

    onAddToCart(product, quantity);
    toast.success("Added to cart");
    onClose();
    setQuantity(1);
  };

  const handleProceedToCheckout = () => {
    if (outOfStock) {
      toast.error("This product is out of stock");
      return;
    }

    if (quantity < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }

    if (quantity > availableQty) {
      toast.error(`Only ${availableQty} available`);
      return;
    }

    onBuyNow(product, quantity);
    onClose();
    setQuantity(1);
  };

  const handleClose = () => {
    setQuantity(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">
              Product Details
            </h3>

            <p className="text-sm text-gray-500">
              Review item before adding to cart
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-48 object-cover rounded-2xl bg-gray-200"
          />

          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {product.name}
            </h2>

            <div className="flex items-center gap-2 mt-1">
              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              <span className="text-sm font-semibold text-gray-800">
                {product.rating
                  ? Number(product.rating).toFixed(1)
                  : "No ratings"}
              </span>
              <span className="text-xs text-gray-500">
                ({product.ratingCount || product.feedback || feedbacks.length} reviews)
              </span>
            </div>

            <p className="text-green-600 font-bold mt-2">{product.price}</p>

            <div className="flex items-center gap-1 text-sm text-gray-600 mt-2">
              <MapPin className="w-4 h-4" />
              <span>{product.location}</span>
            </div>

            {product.seller && (
              <div className="flex items-center gap-1 text-sm text-gray-600 mt-1">
                <User className="w-4 h-4" />
                <span>{product.seller}</span>
              </div>
            )}

            {product.quantity && (
              <div
                className={`flex items-center gap-1 text-sm mt-1 ${
                  outOfStock ? "text-red-600 font-bold" : "text-green-600"
                }`}
              >
                <Package className="w-4 h-4" />
                <span>{outOfStock ? "Out of Stock" : product.quantity}</span>
              </div>
            )}

            {product.quantitySold && (
              <p className="text-xs text-blue-600 font-medium mt-1">
                Sold: {product.quantitySold}
              </p>
            )}
          </div>

          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Quantity
            </label>

            <input
              type="number"
              min="1"
              max={availableQty || 1}
              value={quantity}
              disabled={outOfStock}
              onChange={(event) => setQuantity(Number(event.target.value) || 1)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 bg-white disabled:bg-gray-100"
            />

            {!outOfStock && (
              <p className="text-xs text-gray-500 mt-1">
                Available: {availableQty}
              </p>
            )}
          </div>

          <div className="bg-green-50 rounded-xl p-4 border border-green-200">
            <div className="flex justify-between mb-2">
              <span className="text-sm text-gray-700">Price per unit</span>

              <span className="font-semibold text-gray-900">
                KSh {product.priceValue.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="font-semibold text-gray-700">Total</span>

              <span className="text-lg font-bold text-green-600">
                KSh {totalPrice.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="bg-white border rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-gray-900">Customer Reviews</h4>
              <span className="text-xs text-gray-500">
                {feedbacks.length} review{feedbacks.length === 1 ? "" : "s"}
              </span>
            </div>

            {loadingFeedbacks ? (
              <p className="text-sm text-gray-500">Loading reviews...</p>
            ) : feedbacks.length > 0 ? (
              <div className="space-y-3">
                {feedbacks.map((feedback) => (
                  <div
                    key={feedback.id}
                    className="border rounded-xl p-3 bg-gray-50"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <User className="w-4 h-4 text-green-700" />
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-gray-900">
  {maskBuyerName(feedback.buyer_name)}
</p>
                          <p className="text-xs text-gray-500">
                            Verified Purchase
                          </p>
                        </div>
                      </div>

                      <span className="text-sm font-bold text-yellow-600">
                        ⭐{" "}
                        {Number(
                          feedback.product_rating || feedback.seller_rating || 0
                        ).toFixed(1)}
                      </span>
                    </div>

                    {feedback.feedback_text ? (
                      <p className="text-sm text-gray-700 mt-2">
                        “{feedback.feedback_text}”
                      </p>
                    ) : (
                      <p className="text-sm text-gray-400 mt-2">
                        No written comment.
                      </p>
                    )}

                    <p className="text-xs text-gray-400 mt-2">
                      {formatDate(feedback.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 flex gap-2">
                <MessageCircle className="w-5 h-5 text-blue-600" />
                <p className="text-sm text-blue-800">
                  No reviews yet. Buyers will see feedback here after purchases.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 bg-white p-5 border-t border-gray-200">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={outOfStock}
              className={`py-3 border-2 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors ${
                outOfStock
                  ? "border-gray-300 text-gray-400 cursor-not-allowed"
                  : "border-green-600 text-green-600 hover:bg-green-50"
              }`}
            >
              <ShoppingCart className="w-5 h-5" />
              Add Cart
            </button>

            <button
              type="button"
              onClick={handleProceedToCheckout}
              disabled={outOfStock}
              className={`w-full py-4 rounded-xl font-semibold ${
                outOfStock
                  ? "bg-gray-300 text-white cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-700 text-white"
              }`}
            >
              {outOfStock ? "Out of Stock" : "Proceed to Checkout"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}