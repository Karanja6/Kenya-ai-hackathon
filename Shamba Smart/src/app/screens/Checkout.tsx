import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, Wallet, X } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import WalletPaymentModal from "../components/WalletPaymentModal";
import OrderSuccessModal from "../components/OrderSuccessModal";
import { KENYA_LOCATIONS, getDeliveryFee } from "../utils/kenyaLocations";
import { cleanDigits, isValidPhoneNumber } from "../utils/validation";
import { ordersApi, authApi } from "../utils/api";

interface SavedAddress {
  id: number;
  full_name: string;
  phone_number: string;
  label: string;
  address_line: string;
  apartment?: string;
  town: string;
  county: string;
  postal_code?: string;
  delivery_location: string;
  is_default: boolean;
}

export default function Checkout() {
  const navigate = useNavigate();

  const [cart, setCart] = useState<any[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);

  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [label, setLabel] = useState("Home");
  const [addressLine, setAddressLine] = useState("");
  const [apartment, setApartment] = useState("");
  const [county, setCounty] = useState("");
  const [town, setTown] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [isDefault, setIsDefault] = useState(true);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);

  useEffect(() => {
    const storedCart = JSON.parse(localStorage.getItem("cart") || "[]");
    setCart(storedCart);
    loadAddresses();
  }, []);

  const loadAddresses = async () => {
    try {
      const me = await authApi.me();
      const user = me.user;

      const response = await authApi.getDeliveryOptions();
      const addresses: SavedAddress[] = response.addresses || [];

      setSavedAddresses(addresses);

      const defaultAddress =
        addresses.find((address) => address.is_default) || addresses[0];

      if (defaultAddress) {
        setSelectedAddressId(String(defaultAddress.id));
      } else {
        setFullName(user?.fullName || user?.full_name || "");
        setPhoneNumber(cleanDigits(user?.contact || "", 10));
        setShowEditModal(true);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to load shipping addresses");
    }
  };

  const selectedAddress = useMemo(
    () =>
      savedAddresses.find(
        (address) => String(address.id) === String(selectedAddressId)
      ),
    [savedAddresses, selectedAddressId]
  );

  const counties = Object.keys(KENYA_LOCATIONS);
  const towns = county ? KENYA_LOCATIONS[county] || [] : [];

  const itemsTotal = cart.reduce((sum, item) => sum + Number(item.total || 0), 0);

  const deliveryFee =
    selectedAddress?.county && selectedAddress?.town
      ? getDeliveryFee(selectedAddress.county, selectedAddress.town)
      : 0;

  const totalAmount = itemsTotal + deliveryFee;

  const canPay =
    cart.length > 0 &&
    selectedAddress &&
    isValidPhoneNumber(selectedAddress.phone_number);

  const resetForm = () => {
    setEditingAddressId(null);
    setFullName("");
    setPhoneNumber("");
    setLabel("Home");
    setAddressLine("");
    setApartment("");
    setCounty("");
    setTown("");
    setPostalCode("");
    setIsDefault(true);
  };

  const startAddAddress = async () => {
    resetForm();

    try {
      const me = await authApi.me();
      const user = me.user;

      setFullName(user?.fullName || user?.full_name || "");
      setPhoneNumber(cleanDigits(user?.contact || "", 10));
    } catch {
      // ignore
    }

    setShowAddressModal(false);
    setShowEditModal(true);
  };

  const startEditAddress = (address: SavedAddress) => {
    setEditingAddressId(address.id);
    setFullName(address.full_name || "");
    setPhoneNumber(cleanDigits(address.phone_number || "", 10));
    setLabel(address.label || "Home");
    setAddressLine(address.address_line || "");
    setApartment(address.apartment || "");
    setCounty(address.county || "");
    setTown(address.town || "");
    setPostalCode(address.postal_code || "");
    setIsDefault(address.is_default || false);

    setShowAddressModal(false);
    setShowEditModal(true);
  };

  const buildDeliveryLocation = () => {
    return [
      addressLine.trim(),
      apartment.trim(),
      town.trim(),
      county.trim(),
      "Kenya",
      postalCode.trim(),
    ]
      .filter(Boolean)
      .join(", ");
  };

  const saveAddress = async () => {
    if (!fullName.trim()) {
      toast.error("Please enter contact name");
      return;
    }

    if (!isValidPhoneNumber(phoneNumber)) {
      toast.error("Enter a valid phone number");
      return;
    }

    if (!addressLine.trim() || !county || !town) {
      toast.error("Address, county, and town are required");
      return;
    }

    const payload = {
      full_name: fullName.trim(),
      phone_number: phoneNumber,
      label: label.trim() || "Home",
      address_line: addressLine.trim(),
      apartment: apartment.trim(),
      town,
      county,
      postal_code: postalCode.trim(),
      delivery_location: buildDeliveryLocation(),
      is_default: isDefault,
    };

    try {
      if (editingAddressId) {
        await authApi.updateAddress(editingAddressId, payload);
        toast.success("Shipping address updated");
      } else {
        await authApi.saveAddress(payload);
        toast.success("Shipping address saved");
      }

      setShowEditModal(false);
      await loadAddresses();
    } catch (error: any) {
      toast.error(error.message || "Failed to save address");
    }
  };

  const setDefaultAddress = async (addressId: number) => {
    try {
      await authApi.setDefaultAddress(addressId);
      toast.success("Default address updated");
      await loadAddresses();
    } catch (error: any) {
      toast.error(error.message || "Failed to set default address");
    }
  };

  const createOrder = async () => {
    if (!selectedAddress) {
      toast.error("Select shipping address");
      return;
    }

    try {
      setIsCreatingOrder(true);

      const orderItems = cart.map((item) => ({
        id: item.id,
        product_id: item.id,
        name: item.name,
        product_name: item.name,
        quantity: Number(item.quantity || 1),
        priceValue: Number(item.priceValue || 0),
        price_value: Number(item.priceValue || 0),
        total_price: Number(item.total || 0),
      }));

      await ordersApi.create({
        items: orderItems,
        delivery_location: selectedAddress.delivery_location,
        delivery_fee: deliveryFee,
        total_amount: totalAmount,
        phone_number: selectedAddress.phone_number,
        county: selectedAddress.county,
        town: selectedAddress.town,
      });

      localStorage.removeItem("cart");
      setCart([]);
      setShowPaymentModal(false);
      setShowSuccessModal(true);

      toast.success("Order saved successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to save order");
    } finally {
      setIsCreatingOrder(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-5 border-b">
        <button
          type="button"
          onClick={() => navigate("/cart")}
          className="flex items-center gap-2 text-gray-700 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Cart
        </button>

        <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
        <p className="text-gray-600">Confirm delivery and payment</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        <div className="bg-white p-5 border shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-bold text-gray-900 mb-3">Shipping address</h2>

              {selectedAddress ? (
                <>
                  <p className="text-sm font-bold text-gray-900">
                    {selectedAddress.full_name}
                    <span className="ml-3 font-normal text-gray-500">
                      +254 {selectedAddress.phone_number.replace(/^0/, "")}
                    </span>
                  </p>

                  <p className="text-sm text-gray-700 mt-1">
                    {selectedAddress.address_line}
                  </p>

                  <p className="text-sm text-gray-700">
                    {selectedAddress.town}, {selectedAddress.county}, Kenya{" "}
                    {selectedAddress.postal_code}
                  </p>
                </>
              ) : (
                <p className="text-sm text-gray-500">
                  No shipping address selected.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAddressModal(true)}
              className="text-blue-600 font-bold text-sm"
            >
              Change
            </button>
          </div>
        </div>

        {selectedAddress && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <p className="text-sm text-gray-700">Delivery Fees</p>
            <p className="text-xl font-bold text-green-700">
              KSh {deliveryFee.toLocaleString()}
            </p>
          </div>
        )}

        <div className="bg-white rounded-2xl p-5 border shadow-sm">
          <h2 className="font-bold text-gray-900 mb-3">Order Summary</h2>

          <div className="space-y-3">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.name} x {item.quantity}
                </span>
                <span>KSh {Number(item.total || 0).toLocaleString()}</span>
              </div>
            ))}
          </div>

          <div className="border-t mt-4 pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Items Total</span>
              <span>KSh {itemsTotal.toLocaleString()}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span>Delivery Fees</span>
              <span>KSh {deliveryFee.toLocaleString()}</span>
            </div>

            <div className="flex justify-between pt-2 border-t">
              <span className="font-bold">Total</span>
              <span className="font-bold text-green-600">
                KSh {totalAmount.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!canPay || isCreatingOrder}
          onClick={() => setShowPaymentModal(true)}
          className="w-full py-4 bg-green-600 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
        >
          <Wallet className="w-5 h-5" />
          {isCreatingOrder ? "Saving Order..." : "Pay with Wallet"}
        </button>
      </div>

      {showAddressModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-lg">Shipping address</h2>

              <button
                type="button"
                onClick={() => setShowAddressModal(false)}
                className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {savedAddresses.map((address) => (
                <div
                  key={address.id}
                  className={`border rounded-xl p-4 flex gap-3 ${
                    selectedAddressId === String(address.id)
                      ? "border-red-400"
                      : "border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    checked={selectedAddressId === String(address.id)}
                    onChange={() => setSelectedAddressId(String(address.id))}
                    className="mt-1"
                  />

                  <div className="flex-1">
                    <div className="flex justify-between gap-3">
                      <p className="font-bold text-sm">
                        {address.full_name}
                        <span className="ml-2 font-normal text-gray-500">
                          +254 {address.phone_number.replace(/^0/, "")}
                        </span>
                      </p>

                      <button
                        type="button"
                        onClick={() => startEditAddress(address)}
                        className="text-blue-600 text-sm font-semibold"
                      >
                        Edit
                      </button>
                    </div>

                    <p className="text-sm text-gray-600 mt-1">
                      {address.address_line}
                    </p>

                    <p className="text-sm text-gray-600">
                      {address.town}, {address.county}, Kenya{" "}
                      {address.postal_code}
                    </p>

                    {address.is_default ? (
                      <span className="inline-block mt-3 px-3 py-1 bg-red-50 text-red-500 text-xs rounded">
                        Default
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(address.id)}
                        className="text-blue-600 text-sm mt-2"
                      >
                        Set as default
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {savedAddresses.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-8">
                  No shipping addresses yet.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={startAddAddress}
              className="mt-4 w-full py-3 border rounded-xl font-semibold"
            >
              + Add new address
            </button>

            <button
              type="button"
              onClick={() => setShowAddressModal(false)}
              disabled={!selectedAddressId}
              className="mt-4 w-full py-3 bg-red-500 disabled:bg-gray-300 text-white rounded-xl font-bold"
            >
              Confirm
            </button>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-lg">
                {editingAddressId ? "Edit shipping address" : "Add shipping address"}
              </h2>

              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <h3 className="font-bold">Contact information</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contact name"
                  className="w-full px-4 py-3 border rounded-xl"
                />

                <input
                  value={phoneNumber}
                  onChange={(e) =>
                    setPhoneNumber(cleanDigits(e.target.value, 10))
                  }
                  placeholder="Phone number e.g. 0790413351"
                  className="w-full px-4 py-3 border rounded-xl"
                />
              </div>

              <h3 className="font-bold pt-3">Address</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="Address e.g. Green estate"
                  className="w-full px-4 py-3 border rounded-xl"
                />

                <input
                  value={apartment}
                  onChange={(e) => setApartment(e.target.value)}
                  placeholder="Apt, suite, unit optional"
                  className="w-full px-4 py-3 border rounded-xl"
                />

                <select
                  value={county}
                  onChange={(e) => {
                    setCounty(e.target.value);
                    setTown("");
                  }}
                  className="w-full px-4 py-3 border rounded-xl bg-white"
                >
                  <option value="">Select county</option>
                  {counties.map((countyName) => (
                    <option key={countyName} value={countyName}>
                      {countyName}
                    </option>
                  ))}
                </select>

                <select
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  disabled={!county}
                  className="w-full px-4 py-3 border rounded-xl bg-white disabled:bg-gray-100"
                >
                  <option value="">Select town</option>
                  {(KENYA_LOCATIONS[county] || []).map((townName) => (
                    <option key={townName} value={townName}>
                      {townName}
                    </option>
                  ))}
                </select>

                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="Postal code e.g. 00100"
                  className="w-full px-4 py-3 border rounded-xl"
                />

                <input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Label e.g. Home, Work"
                  className="w-full px-4 py-3 border rounded-xl"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                />
                Set as default shipping address
              </label>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={saveAddress}
                  className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold"
                >
                  Confirm
                </button>

                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 py-3 border rounded-xl font-bold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <WalletPaymentModal
        open={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        amount={totalAmount}
        onSuccess={createOrder}
      />

      <OrderSuccessModal
        open={showSuccessModal}
        onClose={() => {
          setShowSuccessModal(false);
          navigate("/orders");
        }}
      />
    </div>
  );
}