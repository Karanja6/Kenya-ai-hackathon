import { useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Star,
  Phone,
  MessageCircle,
  Filter,
  Loader2,
  User,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import ChatModal from "../components/ChatModal";
import { expertsApi } from "../utils/api";

interface Expert {
  id: string;
  name: string;
  specialty: string;
  location: string;
  price: string;
  rating: number;
  reviews: number;
  available: boolean;
  image?: string;
  phone?: string;
  threadId?: string | number;
}

function formatExpert(row: any): Expert {
  return {
    id: String(row.id),
    name: row.full_name || row.name || "Expert",
    specialty: row.specialty || "Farming Specialist",
    location: row.expert_location || row.location || "Kenya",
    price: `KSh ${Number(
      row.consultation_fee || 0
    ).toLocaleString()}/consultation`,
    rating: Number(row.rating || 5.0),
    reviews: Number(row.reviews_count || row.reviews || 0),
    available: row.expert_available ?? row.available ?? true,
    image: row.expert_image || row.image || "",
    phone: row.contact || "",
  };
}

export default function Advice() {
  const navigate = useNavigate();

  const [showFilters, setShowFilters] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [selectedSpecialty, setSelectedSpecialty] = useState("all");
  const [showChatModal, setShowChatModal] = useState(false);
  const [selectedExpert, setSelectedExpert] = useState<Expert | null>(null);
  const [experts, setExperts] = useState<Expert[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingChatId, setStartingChatId] = useState<string | null>(null);

  const loadExperts = async () => {
    try {
      setLoading(true);

      const response = await expertsApi.getAll({
        location: selectedLocation,
        specialty: selectedSpecialty,
      });

      setExperts((response.experts || []).map(formatExpert));
    } catch (error: any) {
      toast.error(error.message || "Failed to load experts");
      setExperts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExperts();
  }, [selectedLocation, selectedSpecialty]);

  const locations = useMemo(() => {
    const unique = Array.from(new Set(experts.map((expert) => expert.location)));
    return unique.length > 0 ? unique : ["Nairobi", "Kiambu", "Nakuru"];
  }, [experts]);

  const specialties = useMemo(() => {
    const unique = Array.from(
      new Set(experts.map((expert) => expert.specialty))
    );

    return unique.length > 0
      ? unique
      : ["Crop Management", "Pest Control", "Soil Health", "Organic Farming"];
  }, [experts]);

  const handleCall = (expert: Expert) => {
    if (!expert.phone) {
      toast.error("This expert has no phone number saved");
      return;
    }

    window.location.href = `tel:${expert.phone}`;
  };

  const handleOpenChat = async (expert: Expert) => {
    try {
      setStartingChatId(expert.id);

      const response = await expertsApi.startChat(expert.id);

      setSelectedExpert({
        ...expert,
        threadId: response.threadId,
      });

      setShowChatModal(true);
    } catch (error: any) {
      toast.error(error.message || "Failed to start expert chat");
    } finally {
      setStartingChatId(null);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-6 border-b border-gray-200">
        <button
          type="button"
          onClick={() => navigate("/chats")}
          className="flex items-center gap-2 text-gray-700 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Chats
        </button>

        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          Expert Advice
        </h1>
        <p className="text-gray-600">Connect with farming specialists</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className="w-full py-3 bg-white border border-gray-300 text-gray-700 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-gray-50"
        >
          <Filter className="w-5 h-5" />
          Filter Experts
        </button>

        {showFilters && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-4">
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-white"
            >
              <option value="all">All Locations</option>
              {locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>

            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-white"
            >
              <option value="all">All Specialties</option>
              {specialties.map((specialty) => (
                <option key={specialty} value={specialty}>
                  {specialty}
                </option>
              ))}
            </select>
          </div>
        )}

        {loading ? (
          <div className="text-center bg-white rounded-2xl p-10">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Loading experts...</p>
          </div>
        ) : experts.length > 0 ? (
          <div className="space-y-4">
            {experts.map((expert) => (
              <div
                key={expert.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100"
              >
                <div className="p-4">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-16 h-16 bg-gray-100 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {expert.image ? (
                        <img
                          src={expert.image}
                          alt={expert.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-8 h-8 text-gray-400" />
                      )}
                    </div>

                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-lg mb-1">
                        {expert.name}
                      </h3>

                      <p className="text-green-600 font-medium text-sm mb-2">
                        {expert.specialty}
                      </p>

                      <div className="flex items-center gap-4 text-sm text-gray-600 flex-wrap">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          <span>{expert.location}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span>
                            {expert.rating.toFixed(1)} ({expert.reviews})
                          </span>
                        </div>
                      </div>
                    </div>

                    {expert.available && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                        Available
                      </span>
                    )}
                  </div>

                  <div className="mb-4 p-3 bg-gray-50 rounded-xl">
                    <p className="text-gray-900 font-semibold">
                      {expert.price}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleOpenChat(expert)}
                      disabled={startingChatId === expert.id}
                      className="py-3 border-2 border-green-600 text-green-600 rounded-xl font-medium hover:bg-green-50 flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {startingChatId === expert.id ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <MessageCircle className="w-5 h-5" />
                      )}
                      Message
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCall(expert)}
                      className="py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium flex items-center justify-center gap-2"
                    >
                      <Phone className="w-5 h-5" />
                      Call Now
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center bg-white rounded-2xl p-10">
            <p className="text-gray-500">
              No experts found matching your filters
            </p>

            <button
              type="button"
              onClick={() => {
                setSelectedLocation("all");
                setSelectedSpecialty("all");
              }}
              className="mt-4 text-green-600 font-semibold"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      <ChatModal
        open={showChatModal}
        onClose={() => setShowChatModal(false)}
        recipientName={selectedExpert?.name || "Expert"}
        recipientType="expert"
        subtitle={selectedExpert?.specialty}
        avatarUrl={selectedExpert?.image}
        threadId={selectedExpert?.threadId}
        onMessageSent={() => {}}
        onChatDeleted={() => setShowChatModal(false)}
      />
    </div>
  );
}