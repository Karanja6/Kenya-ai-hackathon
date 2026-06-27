import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  MapPin,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

interface CartItem {
  id: string;
  name: string;
  price: string;
  priceValue: number;
  location: string;
  image: string;
  seller?: string;
  quantity: number;
  total: number;
}

export default function Cart() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartItem[]>([]);

  const loadCart = () => {
    const storedCart = JSON.parse(localStorage.getItem("cart") || "[]");

    const safeCart = storedCart.map((item: any) => ({
      id: item.id,
      name: item.name || "Unknown Product",
      price: item.price || "KSh 0",
      priceValue: Number(item.priceValue || 0),
      location: item.location || "Unknown",
      image:
        item.image ||
        "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400",
      seller: item.seller || "Seller",
      quantity: Number(item.quantity || 1),
      total: Number(item.total || Number(item.priceValue || 0) * Number(item.quantity || 1)),
    }));

    setCart(safeCart);
    localStorage.setItem("cart", JSON.stringify(safeCart));
  };

  useEffect(() => {
    loadCart();
  }, []);

  const saveCart = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
  };

  const increaseQuantity = (id: string) => {
    const updatedCart = cart.map((item) =>
      item.id === id
        ? {
            ...item,
            quantity: item.quantity + 1,
            total: (item.quantity + 1) * item.priceValue,
          }
        : item
    );

    saveCart(updatedCart);
  };

  const decreaseQuantity = (id: string) => {
    const updatedCart = cart
      .map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: item.quantity - 1,
              total: (item.quantity - 1) * item.priceValue,
            }
          : item
      )
      .filter((item) => item.quantity > 0);

    saveCart(updatedCart);
  };

  const removeItem = (id: string) => {
    const updatedCart = cart.filter((item) => item.id !== id);
    saveCart(updatedCart);
    toast.success("Item removed from cart");
  };

  const clearCart = () => {
    saveCart([]);
    toast.success("Cart cleared");
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-gradient-to-br from-green-600 to-green-700 text-white px-4 pt-6 pb-6 rounded-b-3xl">
        <button
          type="button"
          onClick={() => navigate("/market")}
          className="flex items-center gap-2 mb-4 text-white/90"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Back to Market</span>
        </button>

        <h1 className="text-2xl font-bold">My Cart</h1>
        <p className="text-green-100 text-sm mt-1">
          {cart.length} item{cart.length !== 1 ? "s" : ""} selected
        </p>
      </div>

      <div className="px-4 py-6 space-y-4">
        {cart.length > 0 ? (
          <>
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm"
                >
                  <div className="flex gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 rounded-xl object-cover bg-gray-200"
                    />

                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-gray-900 text-sm">
                            {item.name}
                          </h3>

                          <p className="text-green-600 font-bold text-sm mt-1">
                            {item.price}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                        <MapPin className="w-3 h-3" />
                        <span>{item.location}</span>
                      </div>

                      {item.seller && (
                        <p className="text-xs text-gray-500 mt-1">
                          {item.seller}
                        </p>
                      )}

                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(item.id)}
                            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                          >
                            <Minus className="w-4 h-4" />
                          </button>

                          <span className="font-semibold text-gray-900 min-w-6 text-center">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() => increaseQuantity(item.id)}
                            className="w-8 h-8 rounded-full bg-green-100 text-green-700 flex items-center justify-center"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="font-bold text-gray-900">
                          KSh {item.total.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <div className="flex justify-between mb-4">
                <span className="font-semibold text-gray-700">Total</span>
                <span className="text-xl font-bold text-green-600">
                  KSh {totalAmount.toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                onClick={() => navigate("/checkout")}
                className="w-full py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold"
              >
                Proceed to Checkout
              </button>

              <button
                type="button"
                onClick={clearCart}
                className="w-full py-3 mt-3 bg-red-50 text-red-600 rounded-xl font-medium"
              >
                Clear Cart
              </button>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-sm">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingCart className="w-8 h-8 text-green-600" />
            </div>

            <h2 className="font-bold text-gray-900 mb-2">
              Your cart is empty
            </h2>

            <p className="text-gray-500 text-sm mb-5">
              Add products from the marketplace first.
            </p>

            <button
              type="button"
              onClick={() => navigate("/market")}
              className="px-5 py-3 bg-green-600 text-white rounded-xl font-semibold"
            >
              Go to Marketplace
            </button>
          </div>
        )}
      </div>
    </div>
  );
}