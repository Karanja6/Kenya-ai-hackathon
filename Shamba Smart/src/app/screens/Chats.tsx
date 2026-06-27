import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  User,
  MessageCircle,
  ShoppingBag,
  Truck,
  Trash2,
  X,
  Stethoscope,
  PlusCircle,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import ChatModal from "../components/ChatModal";
import { chatApi } from "../utils/api";

type ChatType = "buyer" | "seller" | "driver" | "expert";

interface ChatThread {
  id: string | number;
  type: ChatType;
  name: string;
  title: string;
  lastMessage: string;
  unreadCount?: number;
  createdAt?: string;
}

export default function Chats() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<ChatType>("buyer");
  const [selectedThread, setSelectedThread] = useState<ChatThread | null>(null);
  const [threadToDelete, setThreadToDelete] = useState<ChatThread | null>(null);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const [buyerUnread, setBuyerUnread] = useState(0);
  const [sellerUnread, setSellerUnread] = useState(0);
  const [driverUnread, setDriverUnread] = useState(0);
  const [expertUnread, setExpertUnread] = useState(0);

  const loadChats = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setLoading(true);

      const res = await chatApi.getChats();

      const mappedThreads: ChatThread[] = (res.chats || []).map((chat: any) => ({
        id: chat.id,
        type: chat.display_type || chat.chat_type || "seller",
        name: chat.name || "User",
        title: chat.title || "General Chat",
        lastMessage: chat.last_message || "No messages yet",
        unreadCount: Number(chat.unread_count || 0),
        createdAt: chat.created_at,
      }));

      setThreads(mappedThreads);

      setBuyerUnread(
        mappedThreads
          .filter((chat) => chat.type === "buyer")
          .reduce((sum, chat) => sum + Number(chat.unreadCount || 0), 0)
      );

      setSellerUnread(
        mappedThreads
          .filter((chat) => chat.type === "seller")
          .reduce((sum, chat) => sum + Number(chat.unreadCount || 0), 0)
      );

      setDriverUnread(
        mappedThreads
          .filter((chat) => chat.type === "driver")
          .reduce((sum, chat) => sum + Number(chat.unreadCount || 0), 0)
      );

      setExpertUnread(
        mappedThreads
          .filter((chat) => chat.type === "expert")
          .reduce((sum, chat) => sum + Number(chat.unreadCount || 0), 0)
      );
    } catch (err) {
      console.error("LOAD CHATS ERROR:", err);
      toast.error("Failed to load chats");
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChats(true);

    const interval = setInterval(() => {
      loadChats(false);
    }, 5000);

    return () => clearInterval(interval);
  }, [loadChats]);

  const filteredThreads = threads.filter((thread) => thread.type === activeTab);

  const getThreadIcon = (type: ChatType) => {
    if (type === "buyer") return MessageCircle;
    if (type === "seller") return ShoppingBag;
    if (type === "driver") return Truck;
    return Stethoscope;
  };

  const getThreadColors = (type: ChatType) => {
    if (type === "buyer") return "bg-purple-100 text-purple-700";
    if (type === "seller") return "bg-green-100 text-green-700";
    if (type === "driver") return "bg-blue-100 text-blue-700";
    return "bg-orange-100 text-orange-700";
  };

  const confirmDeleteThread = async () => {
    if (!threadToDelete || deleting) return;

    try {
      setDeleting(true);

      await chatApi.deleteChat(threadToDelete.id);

      setThreads((prev) =>
        prev.filter((item) => item.id !== threadToDelete.id)
      );

      if (selectedThread?.id === threadToDelete.id) {
        setSelectedThread(null);
      }

      setThreadToDelete(null);
      toast.success("Chat deleted");
      loadChats(false);
    } catch (err) {
      console.error("DELETE CHAT ERROR:", err);
      toast.error("Failed to delete chat");
    } finally {
      setDeleting(false);
    }
  };

  const TabBadge = ({ count }: { count: number }) =>
    count > 0 ? (
      <span className="absolute -top-1 -right-1 bg-green-600 text-white text-[10px] font-semibold min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
        {count}
      </span>
    ) : null;

  return (
    <div className="bg-gray-50 min-h-screen relative pb-24">
      <div className="bg-white px-4 py-5 border-b">
        <button
          type="button"
          onClick={() => navigate("/market")}
          className="flex items-center gap-2 text-gray-700 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Market
        </button>

        <h1 className="text-2xl font-bold text-gray-900">Chats</h1>
        <p className="text-gray-600">
          Manage buyer, seller, driver, and expert conversations
        </p>
      </div>

      <div className="px-4 py-6 space-y-4">
        <button
          type="button"
          onClick={() => navigate("/advice")}
          className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm"
        >
          <Stethoscope className="w-5 h-5" />
          Ask an Expert
        </button>

        <div className="bg-white rounded-2xl p-1 shadow-sm border border-gray-100 grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("buyer")}
            className={`relative py-3 rounded-xl font-semibold text-xs ${
              activeTab === "buyer"
                ? "bg-purple-600 text-white"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            Buyers
            <TabBadge count={buyerUnread} />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("seller")}
            className={`relative py-3 rounded-xl font-semibold text-xs ${
              activeTab === "seller"
                ? "bg-green-600 text-white"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            Sellers
            <TabBadge count={sellerUnread} />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("driver")}
            className={`relative py-3 rounded-xl font-semibold text-xs ${
              activeTab === "driver"
                ? "bg-blue-600 text-white"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            Drivers
            <TabBadge count={driverUnread} />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("expert")}
            className={`relative py-3 rounded-xl font-semibold text-xs ${
              activeTab === "expert"
                ? "bg-orange-600 text-white"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            Experts
            <TabBadge count={expertUnread} />
          </button>
        </div>

        {loading ? (
          <div className="text-center bg-white rounded-2xl p-10">
            <MessageCircle className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">Loading chats...</p>
          </div>
        ) : filteredThreads.length > 0 ? (
          <div className="space-y-3">
            {filteredThreads.map((thread) => {
              const Icon = getThreadIcon(thread.type);

              return (
                <div
                  key={thread.id}
                  className="w-full bg-white rounded-2xl p-4 border shadow-sm hover:border-green-500 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedThread(thread)}
                      className="flex items-center gap-3 flex-1 text-left"
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center ${getThreadColors(
                          thread.type
                        )}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-900">
                            {thread.name}
                          </h3>

                          {!!thread.unreadCount && thread.unreadCount > 0 && (
                            <span className="bg-green-600 text-white text-[11px] font-semibold min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center">
                              {thread.unreadCount}
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-gray-500 line-clamp-1">
                          {thread.lastMessage || "No messages yet"}
                        </p>
                      </div>

                      <User className="w-4 h-4 text-gray-300" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setThreadToDelete(thread)}
                      className="p-2 rounded-full text-red-500 hover:bg-red-50"
                      title="Delete chat"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center bg-white rounded-2xl p-10">
            <MessageCircle className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No {activeTab} chats yet</p>

            {activeTab === "expert" && (
              <button
                type="button"
                onClick={() => navigate("/advice")}
                className="mt-4 px-4 py-2 bg-orange-600 text-white rounded-xl font-semibold"
              >
                Find an Expert
              </button>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => navigate("/advice")}
        className="fixed bottom-20 right-5 z-40 bg-orange-600 hover:bg-orange-700 text-white rounded-full shadow-xl px-4 py-3 flex items-center gap-2 font-semibold"
      >
        <PlusCircle className="w-5 h-5" />
        Ask Expert
      </button>

      <ChatModal
        open={!!selectedThread}
        onClose={() => {
          setSelectedThread(null);
          loadChats(false);
        }}
        recipientName={selectedThread?.name || "User"}
        recipientType={selectedThread?.type || "buyer"}
        subtitle={
          selectedThread?.type === "expert" ? "Expert consultation" : ""
        }
        threadId={selectedThread?.id}
        onChatDeleted={() => loadChats(false)}
        onMessageSent={() => loadChats(false)}
      />

      {threadToDelete && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-gray-900">Delete chat?</h3>

              <button
                type="button"
                onClick={() => setThreadToDelete(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-5">
              This will remove the conversation from your side. If the other
              person sends a new message, the chat will appear again, but old
              messages will stay hidden from you.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setThreadToDelete(null)}
                className="py-3 rounded-xl border font-medium text-gray-700"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteThread}
                className="py-3 rounded-xl bg-red-600 text-white font-medium disabled:bg-gray-300"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}