import { useEffect, useState } from "react";
import {
  Truck,
  MapPin,
  Phone,
  Star,
  DollarSign,
  ArrowLeft,
  MessageCircle,
  CheckCircle,
  XCircle,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router";
import ChatModal from "../components/ChatModal";
import WalletPaymentModal from "../components/WalletPaymentModal";
import ReusableModal from "../components/ReusableModal";
import { KENYA_LOCATIONS, getDeliveryFee } from "../utils/kenyaLocations";

type SizeUnit = "grams" | "kg" | "tonnes";

interface TruckService {
  id: string;
  name: string;
  county: string;
  town: string;
  route: string;
  price: string;
  feeValue: number;
  rating: number;
  reviews: number;
  capacity: string;
  phone: string;
  available: boolean;
}

interface GoodsDetails {
  goodsName: string;
  size: string;
  unit: SizeUnit;
  isPerishable: boolean;
  isFragile: boolean;
}

interface DeliveryBooking {
  id: string;
  orderNumber: string;
  product: string;
  goodsDetails: GoodsDetails;
  status: "pending" | "in_transit" | "delivered";
  location: string;
  estimatedTime: string;
  driverName: string;
  driverPhone: string;
  deliveryFee: number;
  paymentStatus: "paid" | "unpaid";
  paymentMethod: "wallet";
  trackingSteps: {
    label: string;
    completed: boolean;
    time?: string;
  }[];
}

const createTruckServices = (): TruckService[] => {
  const counties = Object.keys(KENYA_LOCATIONS);

  return counties.map((county, index) => {
    const towns = KENYA_LOCATIONS[county];
    const town = towns[0];
    const secondTown = towns[1] || town;
    const feeValue = getDeliveryFee(county, town) + 1200 + index * 40;

    return {
      id: String(index + 1),
      name: `${county} Farm Transport`,
      county,
      town,
      route: `${town} → ${secondTown} → Nearby farms`,
      price: `KSh ${feeValue.toLocaleString()}/trip`,
      feeValue,
      rating: Number((4.4 + (index % 5) * 0.1).toFixed(1)),
      reviews: 40 + index * 3,
      capacity:
        index % 3 === 0
          ? "Up to 1.5 tons"
          : index % 3 === 1
          ? "Up to 2 tons"
          : "Up to 3 tons",
      phone: `+254 700 ${String(100 + index).padStart(3, "0")} ${String(
        200 + index
      ).padStart(3, "0")}`,
      available: index % 7 !== 0,
    };
  });
};

const TRUCK_SERVICES = createTruckServices();

const defaultGoodsDetails: GoodsDetails = {
  goodsName: "",
  size: "",
  unit: "kg",
  isPerishable: false,
  isFragile: false,
};

export default function DeliveryService() {
  const navigate = useNavigate();

  const [selectedCounty, setSelectedCounty] = useState("");
  const [selectedTown, setSelectedTown] = useState("");
  const [townSearch, setTownSearch] = useState("");
  const [searchRoute, setSearchRoute] = useState("");

  const [selectedService, setSelectedService] =
    useState<TruckService | null>(null);

  const [serviceToPay, setServiceToPay] = useState<TruckService | null>(null);
  const [goodsDetails, setGoodsDetails] =
    useState<GoodsDetails>(defaultGoodsDetails);

  const [bookedServices, setBookedServices] = useState<string[]>([]);

  const [showChatModal, setShowChatModal] = useState(false);
  const [chatDriver, setChatDriver] = useState<TruckService | null>(null);

  useEffect(() => {
    const savedBookings = JSON.parse(
      localStorage.getItem("bookedDeliveryServices") || "[]"
    );

    setBookedServices(savedBookings);
  }, []);

  const counties = Object.keys(KENYA_LOCATIONS);

  const availableTowns = selectedCounty
    ? KENYA_LOCATIONS[selectedCounty] || []
    : [];

  const filteredTowns = availableTowns.filter((town) =>
    town.toLowerCase().includes(townSearch.toLowerCase())
  );

  const saveBookings = (updatedBookings: string[]) => {
    setBookedServices(updatedBookings);
    localStorage.setItem(
      "bookedDeliveryServices",
      JSON.stringify(updatedBookings)
    );
  };

  const resetBookingForm = () => {
    setSelectedService(null);
    setServiceToPay(null);
    setGoodsDetails(defaultGoodsDetails);
  };

  const saveDeliveryToMyDeliveries = (
    service: TruckService,
    details: GoodsDetails
  ) => {
    const existingDeliveries: DeliveryBooking[] = JSON.parse(
      localStorage.getItem("myDeliveries") || "[]"
    );

    const now = new Date();

    const newDelivery: DeliveryBooking = {
      id: `${service.id}-${Date.now()}`,
      orderNumber: `DEL-${now.getFullYear()}-${service.id.padStart(3, "0")}`,
      product: details.goodsName,
      goodsDetails: details,
      status: "in_transit",
      location: service.route,
      estimatedTime: "Driver will confirm",
      driverName: service.name,
      driverPhone: service.phone,
      deliveryFee: service.feeValue,
      paymentStatus: "paid",
      paymentMethod: "wallet",
      trackingSteps: [
        {
          label: "Booking Placed",
          completed: true,
          time: now.toLocaleString(),
        },
        {
          label: "Payment Confirmed",
          completed: true,
          time: now.toLocaleString(),
        },
        {
          label: "Driver Confirmed",
          completed: true,
          time: now.toLocaleString(),
        },
        {
          label: "Truck On Route",
          completed: false,
        },
        {
          label: "Delivered",
          completed: false,
        },
      ],
    };

    localStorage.setItem(
      "myDeliveries",
      JSON.stringify([newDelivery, ...existingDeliveries])
    );
  };

  const filteredServices = TRUCK_SERVICES.filter((service) => {
    const matchesCounty = selectedCounty
      ? service.county === selectedCounty
      : true;

    const matchesTown = selectedTown ? service.town === selectedTown : true;

    const search = searchRoute.toLowerCase();

    const matchesSearch = search
      ? service.route.toLowerCase().includes(search) ||
        service.name.toLowerCase().includes(search) ||
        service.county.toLowerCase().includes(search) ||
        service.town.toLowerCase().includes(search)
      : true;

    return matchesCounty && matchesTown && matchesSearch;
  });

  const isBooked = (serviceId: string) => bookedServices.includes(serviceId);

  const handleBookService = (service: TruckService) => {
    if (isBooked(service.id)) {
      toast.info("This delivery service is already booked");
      return;
    }

    setSelectedService(service);
    setGoodsDetails(defaultGoodsDetails);
  };

  const validateGoodsDetails = () => {
    if (!goodsDetails.goodsName.trim()) {
      toast.error("Please enter the goods to be transported");
      return false;
    }

    if (!goodsDetails.size || Number(goodsDetails.size) <= 0) {
      toast.error("Please enter a valid size");
      return false;
    }

    return true;
  };

  const openPaymentModal = () => {
    if (!selectedService) return;

    if (!validateGoodsDetails()) return;

    setServiceToPay(selectedService);
    setSelectedService(null);
  };

  const confirmPaidBooking = () => {
    if (!serviceToPay) return;

    const updatedBookings = [...bookedServices, serviceToPay.id];

    saveBookings(updatedBookings);
    saveDeliveryToMyDeliveries(serviceToPay, goodsDetails);

    toast.success(`Booking confirmed with ${serviceToPay.name}!`);

    resetBookingForm();
  };

  const cancelBooking = (service: TruckService) => {
  const updatedBookings = bookedServices.filter(
    (id) => id !== service.id
  );

  saveBookings(updatedBookings);

  const deliveries: DeliveryBooking[] = JSON.parse(
    localStorage.getItem("myDeliveries") || "[]"
  );

  const updatedDeliveries = deliveries.filter(
    (delivery) => !delivery.id.startsWith(`${service.id}-`)
  );

  localStorage.setItem(
    "myDeliveries",
    JSON.stringify(updatedDeliveries)
  );

  toast.success(
    `Booking cancelled successfully. Your refund is being processed and may take up to 2 business days.`
  );
};
  const openDriverChat = (service: TruckService) => {
    setChatDriver(service);
    setShowChatModal(true);
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-5 border-b border-gray-200">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-700 mb-4"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          Delivery Services
        </h1>

        <p className="text-gray-600">Find trucks near your location</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        <div className="bg-white rounded-2xl p-5 border shadow-sm space-y-4">
          <h2 className="font-bold text-gray-900">Choose your location</h2>

          <select
            value={selectedCounty}
            onChange={(event) => {
              setSelectedCounty(event.target.value);
              setSelectedTown("");
              setTownSearch("");
            }}
            className="w-full px-4 py-3 border rounded-xl bg-white"
          >
            <option value="">All counties</option>

            {counties.map((county) => (
              <option key={county} value={county}>
                {county}
              </option>
            ))}
          </select>

          <select
            value={selectedTown}
            onChange={(event) => setSelectedTown(event.target.value)}
            disabled={!selectedCounty}
            className="w-full px-4 py-3 border rounded-xl bg-white disabled:bg-gray-100"
          >
            <option value="">All towns</option>

            {filteredTowns.map((town) => (
              <option key={town} value={town}>
                {town}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={searchRoute}
            onChange={(event) => setSearchRoute(event.target.value)}
            placeholder="Search route, county, town, or transporter"
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div className="space-y-3">
          {filteredServices.map((service) => {
            const booked = isBooked(service.id);

            return (
              <div
                key={service.id}
                className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Truck className="w-5 h-5 text-green-600" />

                      <h3 className="font-semibold text-gray-900">
                        {service.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />

                        <span className="font-medium text-gray-900">
                          {service.rating}
                        </span>

                        <span className="text-sm text-gray-500">
                          ({service.reviews})
                        </span>
                      </div>

                      {booked ? (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Booked
                        </span>
                      ) : service.available ? (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                          Available
                        </span>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full font-medium">
                          Unavailable
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-sm mb-4">
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span>
                      {service.town}, {service.county}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span>{service.route}</span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-600">
                    <DollarSign className="w-4 h-4" />
                    <span>Delivery Fees: {service.price}</span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-600">
                    <Truck className="w-4 h-4" />
                    <span>Capacity: {service.capacity}</span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span>{service.phone}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => openDriverChat(service)}
                    disabled={!service.available}
                    className="py-2.5 border-2 border-blue-600 disabled:border-gray-300 disabled:text-gray-400 text-blue-600 rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat
                  </button>

                  {booked ? (
                    <button
                      type="button"
                      onClick={() => cancelBooking(service)}
                      className="py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancel
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBookService(service)}
                      disabled={!service.available}
                      className="py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-medium transition-colors"
                    >
                      {service.available ? "Book" : "Unavailable"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredServices.length === 0 && (
          <div className="text-center py-12">
            <Truck className="w-16 h-16 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">
              No delivery services found for this location or route
            </p>
          </div>
        )}
      </div>

      <ReusableModal
        open={!!selectedService}
        onClose={() => setSelectedService(null)}
        title="Delivery Details"
        subtitle="Add goods information before booking"
        icon={<Truck className="w-5 h-5 text-green-600" />}
        footer={
          <div className="space-y-3">
            <button
              type="button"
              onClick={openPaymentModal}
              className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium flex items-center justify-center gap-2"
            >
              <Wallet className="w-5 h-5" />
              Pay & Book
            </button>

            <button
              type="button"
              onClick={() => setSelectedService(null)}
              className="w-full py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        }
      >
        {selectedService && (
          <>
            <div className="bg-gray-50 rounded-xl p-4">
              <h4 className="font-semibold text-gray-900 mb-3">
                {selectedService.name}
              </h4>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-gray-600">Route:</span>
                  <span className="font-medium text-gray-900 text-right">
                    {selectedService.route}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-600">Fee:</span>
                  <span className="font-medium text-green-600">
                    {selectedService.price}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-600">Capacity:</span>
                  <span className="font-medium text-gray-900">
                    {selectedService.capacity}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Goods to be transported
                </label>

                <input
                  type="text"
                  value={goodsDetails.goodsName}
                  onChange={(event) =>
                    setGoodsDetails((prev) => ({
                      ...prev,
                      goodsName: event.target.value,
                    }))
                  }
                  placeholder="e.g. tomatoes, maize, fertilizer"
                  className="w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Size
                  </label>

                  <input
                    type="number"
                    min="1"
                    value={goodsDetails.size}
                    onChange={(event) =>
                      setGoodsDetails((prev) => ({
                        ...prev,
                        size: event.target.value,
                      }))
                    }
                    placeholder="e.g. 50"
                    className="w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit
                  </label>

                  <select
                    value={goodsDetails.unit}
                    onChange={(event) =>
                      setGoodsDetails((prev) => ({
                        ...prev,
                        unit: event.target.value as SizeUnit,
                      }))
                    }
                    className="w-full px-4 py-3 border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="grams">grams</option>
                    <option value="kg">kg</option>
                    <option value="tonnes">tonnes</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-3 border rounded-xl px-4 py-3 cursor-pointer hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={goodsDetails.isPerishable}
                    onChange={(event) =>
                      setGoodsDetails((prev) => ({
                        ...prev,
                        isPerishable: event.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-green-600"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Perishable
                  </span>
                </label>

                <label className="flex items-center gap-3 border rounded-xl px-4 py-3 cursor-pointer hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={goodsDetails.isFragile}
                    onChange={(event) =>
                      setGoodsDetails((prev) => ({
                        ...prev,
                        isFragile: event.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-green-600"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Fragile
                  </span>
                </label>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openDriverChat(selectedService)}
              className="w-full bg-blue-50 border border-blue-200 rounded-xl p-4 hover:bg-blue-100 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-blue-100 rounded-xl flex items-center justify-center">
                  <MessageCircle className="w-6 h-6 text-blue-600" />
                </div>

                <div className="flex-1 text-left">
                  <h3 className="font-semibold text-gray-900 mb-1">
                    Chat with Driver
                  </h3>

                  <p className="text-sm text-gray-600">
                    Ask about pickup or delivery status
                  </p>
                </div>
              </div>
            </button>

            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-sm text-green-900">
                Payment will be deducted from your wallet before the booking is
                confirmed.
              </p>
            </div>
          </>
        )}
      </ReusableModal>

      <WalletPaymentModal
        open={!!serviceToPay}
        onClose={() => setServiceToPay(null)}
        amount={serviceToPay?.feeValue || 0}
        onSuccess={confirmPaidBooking}
      />

      <ChatModal
        open={showChatModal}
        onClose={() => setShowChatModal(false)}
        recipientName={chatDriver?.name || "Driver"}
        recipientType="driver"
        subtitle={chatDriver?.route}
        storageKey={
          chatDriver ? `delivery-driver-chat-${chatDriver.id}` : undefined
        }
        initialMessages={
          chatDriver
            ? [
                {
                  from: "them",
                  text: `Hello, this is ${chatDriver.name}. I can help you with delivery on ${chatDriver.route}.`,
                  time: "Now",
                },
              ]
            : []
        }
      />
    </div>
  );
}