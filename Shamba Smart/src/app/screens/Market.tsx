import { useCallback, useEffect, useState } from "react";
import {
  ShoppingBag,
  MapPin,
  Search,
  Package,
  MessageCircle,
  ShoppingCart,
  BarChart3,
  Truck,
  Filter,
  Star,
  X,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router";
import ListProduceModal from "../components/ListProduceModal";
import ProductDetailsModal from "../components/ProductDetailsModal";
import ChatModal from "../components/ChatModal";
import { toast } from "sonner";
import { marketApi, ordersApi, chatApi } from "../utils/api";

export interface Product {
  id: string;
  name: string;
  category: "buy" | "sell";
  productType:
    | "seedlings"
    | "seeds"
    | "fertilizer"
    | "pesticide"
    | "fruits"
    | "vegetables"
    | "grains"
    | "tools";
  price: string;
  priceValue: number;
  location: string;
  image: string;
  seller?: string;
  quantity?: string;
  rating: number;
  ratingCount?: number;
  ratingTotal?: number;
  feedback?: number;
  quantitySold?: string;
  walletAmount?: number;
  user_id?: string | number;
  seller_id?: string | number;
}

type CartProduct = Product;

const PRODUCT_TYPES = [
  { label: "All", value: "all" },
  { label: "Seedlings", value: "seedlings" },
  { label: "Seeds", value: "seeds" },
  { label: "Fertilizer", value: "fertilizer" },
  { label: "Pesticide", value: "pesticide" },
  { label: "Fruits", value: "fruits" },
  { label: "Vegetables", value: "vegetables" },
  { label: "Grains", value: "grains" },
  { label: "Tools", value: "tools" },
];

const ACTIVE_ORDER_STATUSES = [
  "processing",
  "confirmed",
  "in_transit",
  "out_for_delivery",
  "delivered_pending_confirmation",
];

function getAvailableQuantity(quantity?: string) {
  return Number(String(quantity || "0").replace(/[^0-9]/g, ""));
}

function getSoldQuantity(quantitySold?: string) {
  return Number(String(quantitySold || "0").replace(/[^0-9]/g, ""));
}

function isOutOfStock(product: Product) {
  return getAvailableQuantity(product.quantity) <= 0;
}

function formatProduct(row: any): Product {
  const priceText = String(row.price || "");

  return {
    id: String(row.id),
    user_id: row.user_id,
    seller_id: row.seller_id,
    name: row.name,
    category: row.category || "sell",
    productType: row.product_type || row.productType || "tools",
    price: priceText.toLowerCase().includes("ksh")
      ? priceText
      : `KSh ${priceText}`,
    priceValue: Number(row.price_value ?? row.priceValue ?? 0),
    location: row.location,
    image:
      row.image ||
      "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400",
    seller: row.seller || "Farmer",
    quantity: row.quantity || "0 unit",
    rating: Number(row.rating ?? 0),
    ratingCount: Number(row.rating_count ?? row.feedback ?? 0),
    ratingTotal: Number(row.rating_total ?? 0),
    feedback: Number(row.feedback ?? 0),
    quantitySold: row.quantity_sold || row.quantitySold || "0 sold",
    walletAmount: Number(row.wallet_amount ?? row.walletAmount ?? 0),
  };
}

export default function Market() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"buy" | "sell" | "delivery">(
    "buy"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [tempSelectedType, setTempSelectedType] = useState("all");
  const [showFilterModal, setShowFilterModal] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showProductDetails, setShowProductDetails] = useState(false);
  const [showListModal, setShowListModal] = useState(false);

  const [cartCount, setCartCount] = useState(0);
  const [ordersCount, setOrdersCount] = useState(0);
  const [chatsCount, setChatsCount] = useState(0);

  const [showChatModal, setShowChatModal] = useState(false);
  const [chatRecipient, setChatRecipient] = useState<{
    name: string;
    type: "seller" | "buyer" | "driver";
    subtitle?: string;
    threadId: string | number;
  } | null>(null);

  const updateCartCount = () => {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");

    setCartCount(
      cart.reduce(
        (total: number, item: any) => total + Number(item.quantity || 0),
        0
      )
    );
  };

  const updateOrdersCount = async () => {
    try {
      const response = await ordersApi.getAll();

      const activeOrders = (response.orders || []).filter((order: any) =>
        ACTIVE_ORDER_STATUSES.includes(String(order.status || "").toLowerCase())
      );

      setOrdersCount(activeOrders.length);
    } catch (error) {
      console.error("Failed to load orders count:", error);
      setOrdersCount(0);
    }
  };
  const updateChatsCount = async () => {
  try {
    const response = await chatApi.getChats();

    const unreadMessages = (response.chats || []).reduce(
      (total: number, chat: any) =>
        total + Number(chat.unread_count || 0),
      0
    );

    setChatsCount(unreadMessages);
  } catch (error) {
    console.error("Failed to load chats count:", error);
    setChatsCount(0);
  }
};

  const loadProducts = useCallback(async () => {
    if (activeTab === "delivery") return;

    try {
      setProductsLoading(true);

      const response = await marketApi.getProducts({
        category: "sell",
        productType: selectedType,
        search: searchQuery,
      });

      const backendProducts = (response.products || []).map(formatProduct);
      setProducts(backendProducts);
    } catch (error: any) {
      toast.error(error.message || "Failed to load market products");
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, [activeTab, selectedType, searchQuery]);

  useEffect(() => {
    updateCartCount();
    updateOrdersCount();
    updateChatsCount();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    const refresh = () => {
      loadProducts();
      updateOrdersCount();
      updateChatsCount();
    };

    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);

    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [loadProducts]);

  const filteredProducts = products.filter((product) => {
    if (selectedType !== "all" && product.productType !== selectedType) {
      return false;
    }

    if (
      searchQuery &&
      !product.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }

    return true;
  });

  const saveProductToCart = (
    product: CartProduct,
    quantity: number,
    showToast = true
  ) => {
    if (isOutOfStock(product)) {
      toast.error("This product is out of stock");
      return;
    }

    const availableQty = getAvailableQuantity(product.quantity);

    if (quantity > availableQty) {
      toast.error(`Only ${availableQty} available`);
      return;
    }

    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const existingItem = cart.find((item: any) => item.id === product.id);
    const existingQty = Number(existingItem?.quantity || 0);

    if (existingQty + quantity > availableQty) {
      toast.error(`Only ${availableQty} available`);
      return;
    }

    const safeProduct = {
      ...product,
      category: product.category || "sell",
      productType: product.productType || "tools",
      rating: product.rating ?? 0,
    };

    const updatedCart = existingItem
      ? cart.map((item: any) =>
          item.id === product.id
            ? {
                ...item,
                quantity: Number(item.quantity || 0) + quantity,
                total:
                  (Number(item.quantity || 0) + quantity) * item.priceValue,
              }
            : item
        )
      : [
          ...cart,
          {
            ...safeProduct,
            quantity,
            total: safeProduct.priceValue * quantity,
          },
        ];

    localStorage.setItem("cart", JSON.stringify(updatedCart));
    updateCartCount();

    if (showToast) toast.success("Added to cart!");
  };

  const handleProceedToCheckout = (product: CartProduct, quantity: number) => {
    if (isOutOfStock(product)) {
      toast.error("This product is out of stock");
      return;
    }

    saveProductToCart(product, quantity, false);
    setShowProductDetails(false);
    setSelectedProduct(null);
    navigate("/checkout");
  };

  const openProductChat = async (product: Product) => {
    try {
      if (activeTab === "sell") {
        navigate(`/chats?productId=${product.id}&type=buyer`);
        return;
      }

      const response = await chatApi.createChat({
        seller_id: product.user_id || product.seller_id,
        product_id: product.id,
        chat_type: "seller",
      });

      setChatRecipient({
        name: product.seller || "Seller",
        type: "seller",
        subtitle: "",
        threadId: response.chat.id,
      });

      setShowChatModal(true);
      updateChatsCount();
    } catch (error: any) {
      toast.error(error.message || "Failed to open chat");
    }
  };

  const openAllBuyerChats = () => {
    navigate("/chats?type=buyer");
  };

  const applyFilter = () => {
    setSelectedType(tempSelectedType);
    setShowFilterModal(false);
  };

  const titlePlaceholder =
    activeTab === "buy" ? "Search products to buy..." : "Search your listings...";

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-gradient-to-br from-green-600 to-green-700 text-white px-4 pt-6 pb-6 rounded-b-3xl">
        <h1 className="text-2xl font-bold">Marketplace</h1>
      </div>

      <div className="px-4 mt-4 pb-6 space-y-4">
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="relative bg-white rounded-2xl p-3 border border-gray-100 shadow-sm flex flex-col items-center gap-2"
          >
            <ShoppingCart className="w-6 h-6 text-green-600" />
            <span className="text-xs font-semibold text-gray-700">Cart</span>

            {cartCount > 0 && (
              <span className="absolute top-2 right-3 bg-red-600 text-white text-[10px] min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate("/orders")}
            className="relative bg-white rounded-2xl p-3 border border-gray-100 shadow-sm flex flex-col items-center gap-2"
          >
            <Package className="w-6 h-6 text-blue-600" />
            <span className="text-xs font-semibold text-gray-700">Orders</span>

            {ordersCount > 0 && (
              <span className="absolute top-2 right-3 bg-blue-600 text-white text-[10px] min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                {ordersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={openAllBuyerChats}
            className="relative bg-white rounded-2xl p-3 border border-gray-100 shadow-sm flex flex-col items-center gap-2"
          >
            <MessageCircle className="w-6 h-6 text-purple-600" />
            <span className="text-xs font-semibold text-gray-700">Chats</span>

            {chatsCount > 0 && (
              <span className="absolute top-2 right-3 bg-purple-600 text-white text-[10px] min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                {chatsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate("/seller-records")}
            className="bg-white rounded-2xl p-3 border border-gray-100 shadow-sm flex flex-col items-center gap-2"
          >
            <BarChart3 className="w-6 h-6 text-indigo-600" />
            <span className="text-xs font-semibold text-gray-700">Records</span>
          </button>
        </div>

        <div className="bg-white rounded-2xl p-1 shadow-sm border border-gray-100 grid grid-cols-2 gap-1">
          {(["buy", "sell"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab);
                setSelectedType("all");
                setTempSelectedType("all");
              }}
              className={`py-3 rounded-xl font-semibold text-sm ${
                activeTab === tab
                  ? "bg-green-600 text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {tab === "buy" ? "Buy Products" : "Sell Produce"}
            </button>
          ))}
        </div>

        {activeTab === "delivery" ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => navigate("/delivery-service")}
              className="w-full bg-white rounded-2xl p-5 shadow-sm border border-gray-100"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-green-100 rounded-xl flex items-center justify-center">
                  <Truck className="w-7 h-7 text-green-600" />
                </div>

                <div className="flex-1 text-left">
                  <h3 className="font-semibold text-gray-900">
                    Delivery Services
                  </h3>
                  <p className="text-sm text-gray-600">
                    Find trucks on your route
                  </p>
                </div>
              </div>
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl p-3 border border-gray-100 shadow-sm">
              <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") loadProducts();
                    }}
                    placeholder={titlePlaceholder}
                    className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={loadProducts}
                  className="w-12 h-12 rounded-xl bg-green-600 text-white flex items-center justify-center"
                >
                  <Search className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTempSelectedType(selectedType);
                    setShowFilterModal(true);
                  }}
                  className="w-12 h-12 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center"
                >
                  <Filter className="w-5 h-5 text-green-700" />
                </button>
              </div>
            </div>

            {productsLoading ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
                <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
                <p className="text-gray-500">Loading products...</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filteredProducts.map((product) => {
                  const availableQty = getAvailableQuantity(product.quantity);
                  const soldQty = getSoldQuantity(product.quantitySold);
                  const outOfStock = availableQty <= 0;
                  const reviewCount =
                    Number(product.ratingCount || product.feedback || 0);

                  return (
                    <div
                      key={product.id}
                      className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100"
                    >
                      <div
                        onClick={() => {
                          setSelectedProduct(product);

                          if (activeTab === "buy") {
                            if (outOfStock) {
                              toast.error("This product is out of stock");
                              return;
                            }

                            setShowProductDetails(true);
                          } else {
                            navigate(`/seller-records/${product.id}`);
                          }
                        }}
                        className="cursor-pointer"
                      >
                        <div className="w-full h-32 bg-gray-200">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="p-3">
                          <h3 className="font-semibold text-gray-900 mb-1 text-sm line-clamp-2">
                            {product.name}
                          </h3>

                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-gray-900">
                                {Number(product.rating || 0).toFixed(1)}
                              </span>
                              <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                            </div>

                            <span className="text-xs font-semibold text-blue-600">
                              {soldQty} sold
                            </span>
                          </div>

                          <p className="text-xs text-gray-500 mb-2">
                            {reviewCount} review{reviewCount === 1 ? "" : "s"}
                          </p>

                          <p className="text-green-600 font-bold mb-2">
                            {product.price}
                          </p>

                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-xs text-gray-600">
                              <MapPin className="w-3 h-3" />
                              <span>{product.location}</span>
                            </div>

                            {product.seller && (
                              <p className="text-xs text-gray-500">
                                {product.seller}
                              </p>
                            )}

                            {outOfStock ? (
                              <p className="text-sm font-bold text-red-600">
                                Out of Stock
                              </p>
                            ) : (
                              <p className="text-sm text-green-700 font-medium">
                                {product.quantity}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-3 pt-0">
                        <button
                          type="button"
                          onClick={() => openProductChat(product)}
                          className={`py-2 border-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 ${
                            activeTab === "buy"
                              ? "border-green-600 text-green-600"
                              : "border-purple-600 text-purple-600"
                          }`}
                        >
                          <MessageCircle className="w-4 h-4" />
                          Chat
                        </button>

                        {activeTab === "buy" ? (
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => {
                              if (outOfStock) {
                                toast.error("This product is out of stock");
                                return;
                              }

                              setSelectedProduct(product);
                              setShowProductDetails(true);
                            }}
                            className={`py-2 rounded-lg text-xs font-semibold ${
                              outOfStock
                                ? "bg-gray-400 text-white cursor-not-allowed"
                                : "bg-green-600 text-white hover:bg-green-700"
                            }`}
                          >
                            {outOfStock ? "Out of Stock" : "Buy Now"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/seller-records/${product.id}`)
                            }
                            className="py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <BarChart3 className="w-4 h-4" />
                            Records
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!productsLoading && filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <ShoppingBag className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">No products found</p>
              </div>
            )}

            {activeTab === "sell" && (
              <button
                type="button"
                onClick={() => setShowListModal(true)}
                className="w-full py-4 bg-green-600 text-white rounded-xl font-semibold text-lg shadow-sm"
              >
                + Add Product
              </button>
            )}
          </>
        )}
      </div>

      {showFilterModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-bold text-lg text-gray-900">
                Filter Products
              </h3>

              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              <h4 className="font-semibold text-gray-900">Category</h4>

              {PRODUCT_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setTempSelectedType(type.value)}
                  className="w-full flex items-center gap-3 text-left py-2"
                >
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                      tempSelectedType === type.value
                        ? "border-green-600"
                        : "border-gray-400"
                    }`}
                  >
                    {tempSelectedType === type.value && (
                      <span className="w-3 h-3 bg-green-600 rounded-full" />
                    )}
                  </span>

                  <span className="text-sm text-gray-800">{type.label}</span>
                </button>
              ))}
            </div>

            <div className="p-5 border-t grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setTempSelectedType("all");
                  setSelectedType("all");
                  setShowFilterModal(false);
                }}
                className="py-3 border rounded-xl font-medium"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={applyFilter}
                className="py-3 bg-green-600 text-white rounded-xl font-medium"
              >
                Save Filter
              </button>
            </div>
          </div>
        </div>
      )}

      <ProductDetailsModal
        open={showProductDetails}
        onClose={() => {
          setShowProductDetails(false);
          setSelectedProduct(null);
        }}
        product={selectedProduct}
        onAddToCart={(product: any, quantity: number) =>
          saveProductToCart(
            {
              ...product,
              productType: product.productType || "tools",
              rating: product.rating ?? 0,
            },
            quantity
          )
        }
        onBuyNow={(product: any, quantity: number) =>
          handleProceedToCheckout(
            {
              ...product,
              productType: product.productType || "tools",
              rating: product.rating ?? 0,
            },
            quantity
          )
        }
      />

      <ListProduceModal
        open={showListModal}
        onClose={() => {
          setShowListModal(false);
          loadProducts();
          updateOrdersCount();
          updateChatsCount();
        }}
      />

      <ChatModal
        open={showChatModal}
        onClose={() => {
          setShowChatModal(false);
          updateChatsCount();
        }}
        recipientName={chatRecipient?.name || "User"}
        recipientType={chatRecipient?.type || "seller"}
        subtitle=""
        threadId={chatRecipient?.threadId}
        onMessageSent={updateChatsCount}
        onChatDeleted={updateChatsCount}
      />
    </div>
  );
}