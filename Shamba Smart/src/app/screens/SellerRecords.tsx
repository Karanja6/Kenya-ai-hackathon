import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Star,
  Wallet,
  Package,
  MessageCircle,
  Loader2,
  PackagePlus,
  User,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { marketApi } from "../utils/api";
import ListProduceModal from "../components/ListProduceModal";

interface SellerProduct {
  id: string;
  name: string;
  category: "buy" | "sell";
  productType?: string;
  product_type?: string;
  price: string;
  location: string;
  image: string;
  seller?: string;
  rating?: number;
  ratingCount?: number;
  feedback?: number;
  quantity?: string;
  quantitySold?: string;
  quantity_sold?: string;
  walletAmount?: number;
  wallet_amount?: number;
  description?: string;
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

function formatProduct(row: any): SellerProduct {
  return {
    id: String(row.id),
    name: row.name,
    category: row.category || "sell",
    productType: row.product_type || row.productType || "tools",
    product_type: row.product_type || row.productType || "tools",
    price: row.price || "KSh 0",
    location: row.location || "Unknown",
    image:
      row.image ||
      "https://images.unsplash.com/photo-1551641506-ee5bf4cb45f1?w=400",
    seller: row.seller || "Farmer",
    rating: Number(row.rating || 0),
    ratingCount: Number(row.rating_count || 0),
    feedback: Number(
      row.feedback || row.feedback_count || row.reviews_count || 0
    ),
    quantity: row.quantity || row.available_quantity || "0 available",
    quantitySold: row.quantity_sold || row.quantitySold || "0 sold",
    quantity_sold: row.quantity_sold || row.quantitySold || "0 sold",
    walletAmount: Number(row.wallet_amount || row.walletAmount || 0),
    wallet_amount: Number(row.wallet_amount || row.walletAmount || 0),
    description: row.description || "",
  };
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

export default function SellerRecords() {
  const params = new URLSearchParams(window.location.search);
  const pathParts = window.location.pathname.split("/");

  const productId =
    pathParts[pathParts.length - 1] !== "seller-records"
      ? pathParts[pathParts.length - 1]
      : params.get("productId");

  const [sellProducts, setSellProducts] = useState<SellerProduct[]>([]);
  const [feedbacksByProduct, setFeedbacksByProduct] = useState<
    Record<string, ProductFeedback[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(
    null
  );

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] =
    useState<SellerProduct | null>(null);

  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [stockProduct, setStockProduct] = useState<SellerProduct | null>(null);

  const loadFeedbacksForProducts = async (products: SellerProduct[]) => {
    const feedbackMap: Record<string, ProductFeedback[]> = {};

    await Promise.all(
      products.map(async (product) => {
        try {
          const response = await marketApi.getProductFeedbacks(product.id);
          feedbackMap[product.id] = response.feedbacks || [];
        } catch {
          feedbackMap[product.id] = [];
        }
      })
    );

    setFeedbacksByProduct(feedbackMap);
  };

  const loadSellerProducts = async () => {
    try {
      setLoading(true);

      const response = await marketApi.getProducts({ category: "sell" });
      const products = (response.products || []).map(formatProduct);

      setSellProducts(products);
      await loadFeedbacksForProducts(products);
    } catch {
      setSellProducts([]);
      setFeedbacksByProduct({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSellerProducts();
  }, []);

  const selectedProduct =
    sellProducts.find((product) => String(product.id) === String(productId)) ||
    null;

  const productList = productId
    ? selectedProduct
      ? [selectedProduct]
      : []
    : sellProducts;

  const totalWallet = sellProducts.reduce(
    (sum, product) =>
      sum + Number(product.wallet_amount || product.walletAmount || 0),
    0
  );

  const totalFeedback = sellProducts.reduce(
    (sum, product) => sum + Number(product.feedback || 0),
    0
  );

  const goToMarket = () => {
    window.location.href = "/market";
  };

  const goToChats = () => {
    window.location.href = "/chats?type=buyer";
  };

  const handleDeleteProduct = (product: SellerProduct) => {
    setProductToDelete(product);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    if (deletingProductId) return;

    setShowDeleteModal(false);
    setProductToDelete(null);
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;

    try {
      setDeletingProductId(productToDelete.id);

      await marketApi.deleteProduct(productToDelete.id);

      setSellProducts((prev) =>
        prev.filter((item) => String(item.id) !== String(productToDelete.id))
      );

      setFeedbacksByProduct((prev) => {
        const updated = { ...prev };
        delete updated[productToDelete.id];
        return updated;
      });

      toast.success("Product deleted successfully");

      const deletedId = productToDelete.id;

      setShowDeleteModal(false);
      setProductToDelete(null);

      if (String(productId) === String(deletedId)) {
        window.location.href = "/seller-records";
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to delete product");
    } finally {
      setDeletingProductId(null);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-5 border-b">
        <button
          type="button"
          onClick={goToMarket}
          className="flex items-center gap-2 text-gray-700 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Market
        </button>

        <h1 className="text-2xl font-bold text-gray-900">
          {productId ? "Product Records" : "Seller Records"}
        </h1>

        <p className="text-gray-600">
          Track sales, feedback, wallet and product performance
        </p>
      </div>

      {!productId && (
        <div className="px-4 pt-6 grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-4 border">
            <Wallet className="w-6 h-6 text-green-600 mb-2" />
            <p className="text-sm text-gray-600">Wallet</p>
            <p className="text-xl font-bold text-green-600">
              KSh {totalWallet.toLocaleString()}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border">
            <MessageCircle className="w-6 h-6 text-purple-600 mb-2" />
            <p className="text-sm text-gray-600">Feedback</p>
            <p className="text-xl font-bold text-gray-900">{totalFeedback}</p>
          </div>
        </div>
      )}

      <div className="px-4 py-6 space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl p-10 text-center border">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Loading seller records...</p>
          </div>
        ) : productList.length > 0 ? (
          productList.map((product) => {
            const feedbacks = feedbacksByProduct[product.id] || [];
            const deleting = deletingProductId === product.id;

            return (
              <div
                key={product.id}
                className="bg-white rounded-2xl border shadow-sm overflow-hidden"
              >
                <div className="bg-yellow-50 border-b border-yellow-100 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-yellow-100 rounded-xl flex items-center justify-center">
                      <Star className="w-6 h-6 text-yellow-600 fill-yellow-400" />
                    </div>

                    <div>
                      <p className="text-sm text-gray-600">Product Rating</p>
                      <p className="text-xl font-bold text-gray-900">
                        {Number(product.rating || 0).toFixed(1)} ⭐
                      </p>
                      <p className="text-xs text-gray-500">
                        {product.ratingCount || product.feedback || 0} reviews
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-gray-600">Feedback</p>
                    <p className="text-xl font-bold text-gray-900">
                      {product.feedback || 0}
                    </p>
                  </div>
                </div>

                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-40 object-cover"
                />

                <div className="p-5 space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-bold text-gray-900">
                        {product.name}
                      </h3>

                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product)}
                        disabled={deleting}
                        className="w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Delete product"
                      >
                        {deleting ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Trash2 className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    <p className="text-green-600 font-bold">{product.price}</p>
                    <p className="text-sm text-gray-600">{product.location}</p>

                    {product.quantity && (
                      <p className="text-sm text-green-700 font-medium mt-1">
                        Available: {product.quantity}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-blue-50 rounded-xl p-4">
                      <Package className="w-5 h-5 text-blue-600 mb-1" />
                      <p className="text-sm text-gray-600">Quantity Sold</p>
                      <p className="font-bold text-gray-900">
                        {product.quantity_sold ||
                          product.quantitySold ||
                          "0 sold"}
                      </p>
                    </div>

                    <div className="bg-green-50 rounded-xl p-4">
                      <Wallet className="w-5 h-5 text-green-600 mb-1" />
                      <p className="text-sm text-gray-600">Wallet</p>
                      <p className="font-bold text-green-600">
                        KSh{" "}
                        {Number(
                          product.wallet_amount || product.walletAmount || 0
                        ).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {product.description && (
                    <div className="bg-gray-50 rounded-xl p-4">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        Description
                      </h4>
                      <p className="text-sm text-gray-600">
                        {product.description}
                      </p>
                    </div>
                  )}

                  <div className="bg-white border rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-gray-900">
                        Customer Feedback
                      </h4>
                      <span className="text-xs text-gray-500">
                        {feedbacks.length} review
                        {feedbacks.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    {feedbacks.length > 0 ? (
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
                                  feedback.product_rating ||
                                    feedback.seller_rating ||
                                    0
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
                      <p className="text-sm text-gray-500">
                        No customer feedback yet.
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        setStockProduct(product);
                        setShowAddStockModal(true);
                      }}
                      className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
                    >
                      <PackagePlus className="w-5 h-5" />
                      Add Stock
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        window.location.href = "/seller-orders";
                      }}
                      className="w-full py-3 bg-green-600 text-white rounded-xl font-semibold"
                    >
                      Manage Seller Orders
                    </button>

                    <button
                      type="button"
                      onClick={goToChats}
                      className="w-full py-3 bg-purple-600 text-white rounded-xl font-semibold"
                    >
                      View Buyer Chats
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center bg-white rounded-2xl p-10">
            <Package className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No seller records found</p>
          </div>
        )}
      </div>

      {showDeleteModal && productToDelete && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="flex justify-end px-4 pt-4">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={!!deletingProductId}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 pb-6 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>

              <h3 className="text-xl font-bold text-gray-900">
                Delete Product
              </h3>

              <p className="text-gray-600 mt-2">
                Are you sure you want to delete
              </p>

              <p className="font-bold text-red-600 mt-1">
                “{productToDelete.name}”
              </p>

              <p className="text-sm text-gray-500 mt-3">
                This action cannot be undone.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 p-5 border-t">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={!!deletingProductId}
                className="py-3 border border-gray-300 rounded-xl font-semibold text-gray-700 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmDeleteProduct}
                disabled={!!deletingProductId}
                className="py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
              >
                {deletingProductId ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Trash2 className="w-5 h-5" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ListProduceModal
        open={showAddStockModal}
        onClose={() => {
          setShowAddStockModal(false);
          setStockProduct(null);
        }}
        mode="addStock"
        product={stockProduct}
        onSuccess={loadSellerProducts}
      />
    </div>
  );
}