import { useEffect, useState } from "react";
import { X, Upload, Save, Loader2, PackagePlus } from "lucide-react";
import { toast } from "sonner";
import { marketApi } from "../utils/api";

interface ProductToEdit {
  id?: string | number;
  name?: string;
  productType?: string;
  product_type?: string;
  quantity?: string;
  price?: string;
  location?: string;
  description?: string;
  image?: string;
  seller?: string;
}

interface ListProduceModalProps {
  open: boolean;
  onClose: () => void;
  mode?: "create" | "addStock";
  product?: ProductToEdit | null;
  onSuccess?: () => void;
}

const PRODUCT_TYPES = [
  { label: "Seedlings", value: "seedlings" },
  { label: "Seeds", value: "seeds" },
  { label: "Fertilizer", value: "fertilizer" },
  { label: "Pesticide", value: "pesticide" },
  { label: "Fruits", value: "fruits" },
  { label: "Vegetables", value: "vegetables" },
  { label: "Grains", value: "grains" },
  { label: "Tools", value: "tools" },
];

function extractPriceValue(price: string) {
  const cleaned = String(price || "").replace(/[^0-9.]/g, "");
  return Number(cleaned || 0);
}

function extractUnit(price: string) {
  const parts = String(price || "").split("/");
  return parts[1]?.trim() || "unit";
}

function formatPrice(price: string) {
  const trimmed = String(price || "").trim();

  if (!trimmed) return "";

  return trimmed.toLowerCase().includes("ksh") ? trimmed : `KSh ${trimmed}`;
}

function extractQuantityNumber(quantity: string) {
  return Number(String(quantity || "").replace(/[^0-9.]/g, "") || 0);
}

function formatQuantity(quantity: string, unit: string) {
  const trimmed = String(quantity || "").trim();

  if (!trimmed) return "";

  const hasUnit = /[a-zA-Z]/.test(trimmed);

  if (hasUnit) return trimmed;

  return `${trimmed} ${unit || "unit"}`;
}

export default function ListProduceModal({
  open,
  onClose,
  mode = "create",
  product = null,
  onSuccess,
}: ListProduceModalProps) {
  const isAddStock = mode === "addStock";

  const [formData, setFormData] = useState({
    productName: "",
    productType: "vegetables",
    quantity: "",
    addQuantity: "",
    price: "",
    location: "",
    description: "",
  });

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setFormData({
      productName: "",
      productType: "vegetables",
      quantity: "",
      addQuantity: "",
      price: "",
      location: "",
      description: "",
    });

    setSelectedImage(null);
  };

  useEffect(() => {
    if (!open) return;

    if (isAddStock && product) {
      setFormData({
        productName: product.name || "",
        productType: product.productType || product.product_type || "vegetables",
        quantity: product.quantity || "",
        addQuantity: "",
        price: product.price || "",
        location: product.location || "",
        description: product.description || "",
      });

      setSelectedImage(product.image || null);
    } else {
      resetForm();
    }
  }, [open, mode, product, isAddStock]);

  if (!open) return null;

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = (loadEvent) => {
      setSelectedImage(loadEvent.target?.result as string);
    };

    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    const productName = formData.productName.trim();
    const productType = formData.productType.trim();
    const quantityInput = formData.quantity.trim();
    const addQuantityInput = formData.addQuantity.trim();
    const priceInput = formData.price.trim();
    const location = formData.location.trim();

    if (!productName || !productType || !priceInput || !location) {
      toast.error("Please fill in all required fields");
      return;
    }

    const finalPrice = formatPrice(priceInput);
    const priceValue = extractPriceValue(finalPrice);
    const unit = extractUnit(finalPrice);

    if (!priceValue || priceValue <= 0) {
      toast.error("Please enter a valid price, for example KSh 60/kg");
      return;
    }

    try {
      setSaving(true);

      if (isAddStock) {
        if (!product?.id) {
          toast.error("Product ID missing");
          return;
        }

        const currentQtyNumber = extractQuantityNumber(quantityInput);
        const addQtyNumber = extractQuantityNumber(addQuantityInput);

        if (!addQtyNumber || addQtyNumber <= 0) {
          toast.error("Enter stock quantity to add");
          return;
        }

        const newQuantity = currentQtyNumber + addQtyNumber;
        const finalQuantity = formatQuantity(String(newQuantity), unit);

        await marketApi.updateProduct(product.id, {
          name: productName,
          category: "sell",
          productType,
          product_type: productType,
          price: finalPrice,
          priceValue,
          price_value: priceValue,
          quantity: finalQuantity,
          unit,
          location,
          image: selectedImage || "",
          seller: product.seller || "Farmer",
          description: formData.description.trim(),
        });

        toast.success("Stock added successfully!");
      } else {
        if (!quantityInput) {
          toast.error("Please enter quantity");
          return;
        }

        const quantityNumber = extractQuantityNumber(quantityInput);

        if (!quantityNumber || quantityNumber <= 0) {
          toast.error("Please enter a valid quantity, for example 100");
          return;
        }

        const finalQuantity = formatQuantity(quantityInput, unit);

        await marketApi.createProduct({
          name: productName,
          category: "sell",
          productType,
          product_type: productType,
          price: finalPrice,
          priceValue,
          price_value: priceValue,
          quantity: finalQuantity,
          unit,
          location,
          image: selectedImage || "",
          seller: "Farmer",
          description: formData.description.trim(),
        });

        toast.success("Listing created successfully!");
      }

      resetForm();
      onSuccess?.();
      onClose();
    } catch (error: any) {
      toast.error(error.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white flex items-center justify-between p-5 border-b border-gray-200 rounded-t-3xl">
          <h3 className="font-bold text-gray-900 text-lg">
            {isAddStock ? "Add Stock" : "Add Product"}
          </h3>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {isAddStock && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex gap-3">
              <PackagePlus className="w-6 h-6 text-green-700" />

              <div>
                <p className="font-semibold text-green-800">
                  Add more stock to this product
                </p>
                <p className="text-sm text-green-700">
                  Product details are prefilled. Only enter the extra quantity.
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Crop/Product Name *
            </label>

            <input
              type="text"
              value={formData.productName}
              disabled={isAddStock}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  productName: event.target.value,
                }))
              }
              placeholder="e.g., Fresh Maize"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl disabled:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Product Type *
            </label>

            <select
              value={formData.productType}
              disabled={isAddStock}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  productType: event.target.value,
                }))
              }
              className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-white disabled:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {PRODUCT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          {isAddStock ? (
            <>
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Current Quantity
                </label>

                <input
                  type="text"
                  value={formData.quantity}
                  disabled
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Quantity to Add *
                </label>

                <input
                  type="text"
                  value={formData.addQuantity}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      addQuantity: event.target.value,
                    }))
                  }
                  placeholder="e.g., 50"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Quantity *
              </label>

              <input
                type="text"
                value={formData.quantity}
                onChange={(event) =>
                  setFormData((prev) => ({
                    ...prev,
                    quantity: event.target.value,
                  }))
                }
                placeholder="e.g., 100 or 100 kg"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Price per Unit *
            </label>

            <input
              type="text"
              value={formData.price}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  price: event.target.value,
                }))
              }
              placeholder="e.g., 100 or KSh 45/kg"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Location *
            </label>

            <input
              type="text"
              value={formData.location}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  location: event.target.value,
                }))
              }
              placeholder="e.g., Nairobi"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {!isAddStock && (
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Upload Image
              </label>

              <label className="block">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />

                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:border-green-400 transition-colors">
                  {selectedImage ? (
                    <img
                      src={selectedImage}
                      alt="Preview"
                      className="w-full h-40 object-cover rounded-lg"
                    />
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">Click to upload</p>
                    </>
                  )}
                </div>
              </label>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Description
            </label>

            <textarea
              value={formData.description}
              onChange={(event) =>
                setFormData((prev) => ({
                  ...prev,
                  description: event.target.value,
                }))
              }
              placeholder="Additional details about your produce..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[80px] resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              {saving
                ? "Saving..."
                : isAddStock
                ? "Add Stock"
                : "Submit Listing"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}