import { useState } from "react";
import { Cloud, TrendingUp, Calendar, MapPin, X, Star } from "lucide-react";
import { toast } from "sonner";

interface NewsItem {
  id: string;
  category: "weather" | "market" | "tips" | "event";
  title: string;
  description: string;
  date: string;
  location?: string;
}

const NEWS_ITEMS: NewsItem[] = [
  {
    id: "1",
    category: "weather",
    title: "Heavy Rainfall Expected",
    description: "50-80mm of rainfall predicted across central Kenya this week.",
    date: "Today",
  },
  {
    id: "2",
    category: "weather",
    title: "Drought Watch: Eastern Region",
    description: "Below-average rainfall expected. Consider drought-resistant crops.",
    date: "Yesterday",
  },
  {
    id: "3",
    category: "market",
    title: "Maize Prices Rising",
    description: "Prices up 12% in Nairobi markets. Good time to sell.",
    date: "2 days ago",
  },
  {
    id: "4",
    category: "market",
    title: "Tomato Market Stabilizes",
    description: "Prices steady at KSh 60/kg across major markets.",
    date: "3 days ago",
  },
  {
    id: "5",
    category: "tips",
    title: "Organic Pest Control Methods",
    description: "Learn natural ways to protect your crops from common pests.",
    date: "4 days ago",
  },
  {
    id: "6",
    category: "tips",
    title: "Water Conservation Tips",
    description: "Save water and improve crop yield with these techniques.",
    date: "5 days ago",
  },
  {
    id: "7",
    category: "event",
    title: "Agriculture Expo",
    description: "National exhibition at Jamhuri Showground this weekend.",
    date: "This weekend",
    location: "Nairobi",
  },
  {
    id: "8",
    category: "event",
    title: "Free Farming Workshop",
    description: "Learn organic farming methods. Registration open.",
    date: "Next week",
    location: "Kiambu",
  },
];

export default function News() {
  const [readItems, setReadItems] = useState<Set<string>>(new Set());
  const [clearedItems, setClearedItems] = useState<Set<string>>(new Set());
  const [interestedEvents, setInterestedEvents] = useState<Set<string>>(new Set());

  const handleMarkRead = (id: string) => {
    setReadItems((prev) => new Set(prev).add(id));
  };

  const handleClear = (id: string) => {
    setClearedItems((prev) => new Set(prev).add(id));
    toast.success("News item removed");
  };

  const handleToggleInterested = (id: string) => {
    setInterestedEvents((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
        toast.success("Removed from interested events");
      } else {
        newSet.add(id);
        toast.success("Added to interested events");
      }
      return newSet;
    });
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "weather":
        return <Cloud className="w-5 h-5 text-blue-600" />;
      case "market":
        return <TrendingUp className="w-5 h-5 text-green-600" />;
      case "tips":
        return <Cloud className="w-5 h-5 text-purple-600" />;
      case "event":
        return <Calendar className="w-5 h-5 text-orange-600" />;
      default:
        return null;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "weather":
        return "bg-blue-50 border-blue-200";
      case "market":
        return "bg-green-50 border-green-200";
      case "tips":
        return "bg-purple-50 border-purple-200";
      case "event":
        return "bg-orange-50 border-orange-200";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const getCategoryLabel = (category: string) => {
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  const groupedNews = {
    weather: NEWS_ITEMS.filter((item) => item.category === "weather" && !clearedItems.has(item.id)),
    market: NEWS_ITEMS.filter((item) => item.category === "market" && !clearedItems.has(item.id)),
    tips: NEWS_ITEMS.filter((item) => item.category === "tips" && !clearedItems.has(item.id)),
    event: NEWS_ITEMS.filter((item) => item.category === "event" && !clearedItems.has(item.id)),
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white px-4 py-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">News & Updates</h1>
        <p className="text-gray-600">Stay informed about farming trends</p>
      </div>

      <div className="px-4 py-6 space-y-8">
        {/* Weather Forecast */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <Cloud className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="font-semibold text-gray-900 text-lg">Weather Forecast</h2>
          </div>
          <div className="space-y-3">
            {groupedNews.weather.map((item) => (
              <div
                key={item.id}
                onClick={() => handleMarkRead(item.id)}
                className={`rounded-xl p-4 border cursor-pointer hover:shadow-md transition-all relative ${getCategoryColor(
                  item.category
                )} ${!readItems.has(item.id) ? "ring-2 ring-blue-300" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{item.title}</h3>
                      {!readItems.has(item.id) && (
                        <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                      )}
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{item.description}</p>
                    <p className="text-xs text-gray-500">{item.date}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClear(item.id);
                    }}
                    className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors flex-shrink-0"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Market Trends */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <h2 className="font-semibold text-gray-900 text-lg">Market Trends</h2>
          </div>
          <div className="space-y-3">
            {groupedNews.market.map((item) => (
              <div
                key={item.id}
                onClick={() => handleMarkRead(item.id)}
                className={`rounded-xl p-4 border cursor-pointer hover:shadow-md transition-all relative ${getCategoryColor(
                  item.category
                )} ${!readItems.has(item.id) ? "ring-2 ring-green-300" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{item.title}</h3>
                      {!readItems.has(item.id) && (
                        <span className="w-2 h-2 bg-green-600 rounded-full"></span>
                      )}
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{item.description}</p>
                    <p className="text-xs text-gray-500">{item.date}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClear(item.id);
                    }}
                    className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors flex-shrink-0"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Farming Tips */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <Cloud className="w-5 h-5 text-purple-600" />
            </div>
            <h2 className="font-semibold text-gray-900 text-lg">Farming Tips</h2>
          </div>
          <div className="space-y-3">
            {groupedNews.tips.map((item) => (
              <div
                key={item.id}
                onClick={() => handleMarkRead(item.id)}
                className={`rounded-xl p-4 border cursor-pointer hover:shadow-md transition-all relative ${getCategoryColor(
                  item.category
                )} ${!readItems.has(item.id) ? "ring-2 ring-purple-300" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{item.title}</h3>
                      {!readItems.has(item.id) && (
                        <span className="w-2 h-2 bg-purple-600 rounded-full"></span>
                      )}
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{item.description}</p>
                    <p className="text-xs text-gray-500">{item.date}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClear(item.id);
                    }}
                    className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors flex-shrink-0"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Events */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
              <Calendar className="w-5 h-5 text-orange-600" />
            </div>
            <h2 className="font-semibold text-gray-900 text-lg">Upcoming Events</h2>
          </div>
          <div className="space-y-3">
            {groupedNews.event.map((item) => (
              <div
                key={item.id}
                onClick={() => handleMarkRead(item.id)}
                className={`rounded-xl p-4 border cursor-pointer hover:shadow-md transition-all relative ${getCategoryColor(
                  item.category
                )} ${!readItems.has(item.id) ? "ring-2 ring-orange-300" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{item.title}</h3>
                      {!readItems.has(item.id) && (
                        <span className="w-2 h-2 bg-orange-600 rounded-full"></span>
                      )}
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{item.description}</p>
                    <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                      <span>{item.date}</span>
                      {item.location && (
                        <>
                          <span>•</span>
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span>{item.location}</span>
                          </div>
                        </>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleInterested(item.id);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                        interestedEvents.has(item.id)
                          ? "bg-orange-600 text-white"
                          : "bg-white border border-orange-300 text-orange-700 hover:bg-orange-50"
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      {interestedEvents.has(item.id) ? "Interested" : "Mark Interested"}
                    </button>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClear(item.id);
                    }}
                    className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors flex-shrink-0"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
