import { useCallback, useEffect, useState } from "react";
import {
  MessageCircle,
  Wallet,
  User,
  Star,
  Bell,
  Settings,
  Loader2,
  LogOut,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import ChatModal from "../components/ChatModal";
import { authApi, chatApi, walletApi } from "../utils/api";

interface ExpertChat {
  id: string | number;
  name: string;
  lastMessage: string;
  unreadCount: number;
  createdAt?: string;
}

export default function ExpertDashboard() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<any>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [chats, setChats] = useState<ExpertChat[]>([]);
  const [selectedChat, setSelectedChat] = useState<ExpertChat | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);

      const meResponse = await authApi.me();
      const user = meResponse.user;

      if (!user || user.role !== "expert") {
        toast.error("This dashboard is only for experts");
        navigate("/login", { replace: true });
        return;
      }

      setProfile(user);

      const walletResponse = await walletApi.get();
      setWalletBalance(Number(walletResponse.wallet?.balance || 0));

      const chatResponse = await chatApi.getChats();

      const expertChats = (chatResponse.chats || [])
        .filter((chat: any) => chat.chat_type === "expert")
        .map((chat: any) => ({
          id: chat.id,
          name: chat.name || "Farmer",
          lastMessage: chat.last_message || "No messages yet",
          unreadCount: Number(chat.unread_count || 0),
          createdAt: chat.created_at,
        }));

      setChats(expertChats);
    } catch (error: any) {
      toast.error(error.message || "Failed to load expert dashboard");
      navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();

    const interval = window.setInterval(() => {
      loadDashboard();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [loadDashboard]);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // continue cleanup even if backend logout fails
    }

    localStorage.clear();
    sessionStorage.clear();

    toast.success("Logged out successfully");
    navigate("/login", { replace: true });
  };

  const unreadTotal = chats.reduce(
    (sum, chat) => sum + Number(chat.unreadCount || 0),
    0
  );

  if (loading && !profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto relative pb-24">
      <div className="bg-gradient-to-br from-green-600 to-green-700 text-white px-4 pt-6 pb-6 rounded-b-3xl">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h1 className="text-2xl font-bold">
              Hello {profile?.fullName?.split(" ")[0] || "Expert"} 👋
            </h1>

            <p className="text-green-100 text-sm mt-1">Expert Dashboard</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center relative"
            >
              <Bell className="w-5 h-5" />
              {unreadTotal > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {unreadTotal}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate("/settings")}
              className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="bg-white/15 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center">
            <User className="w-8 h-8" />
          </div>

          <div className="flex-1">
            <h2 className="font-bold">{profile?.fullName || "Expert"}</h2>
            <p className="text-green-100 text-sm">
              {profile?.specialty || "Farming Specialist"}
            </p>

            <div className="flex items-center gap-1 mt-1 text-sm">
              <Star className="w-4 h-4 fill-yellow-300 text-yellow-300" />
              <span>{Number(profile?.rating || 5).toFixed(1)} Rating</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <button
            type="button"
            onClick={() => navigate("/wallet")}
            className="bg-white/15 rounded-2xl p-4 text-left"
          >
            <Wallet className="w-7 h-7 mb-2" />
            <p className="text-green-100 text-xs">Wallet</p>
            <p className="text-xl font-bold">
              KSh {walletBalance.toLocaleString()}
            </p>
          </button>

          <div className="bg-white/15 rounded-2xl p-4">
            <MessageCircle className="w-7 h-7 mb-2" />
            <p className="text-green-100 text-xs">Consultations</p>
            <p className="text-xl font-bold">{chats.length}</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-5 space-y-4">
        <div>
          <h2 className="font-bold text-gray-900 text-lg mb-3">
            Farmer Chats
          </h2>

          {chats.length > 0 ? (
            <div className="space-y-3">
              {chats.map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => setSelectedChat(chat)}
                  className="w-full bg-white rounded-2xl p-4 border shadow-sm flex items-center gap-3 text-left hover:border-green-500 transition-all"
                >
                  <div className="w-12 h-12 bg-green-100 text-green-700 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {chat.name}
                      </h3>

                      {chat.unreadCount > 0 && (
                        <span className="bg-red-500 text-white text-xs min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-gray-500 truncate">
                      {chat.lastMessage}
                    </p>
                  </div>

                  <MessageCircle className="w-5 h-5 text-green-600" />
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-10 text-center border">
              <MessageCircle className="w-14 h-14 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No farmer consultations yet</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3 border border-red-200 text-red-600 rounded-xl font-semibold flex items-center justify-center gap-2"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>

      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t px-4 py-3 grid grid-cols-3 gap-2">
        <button className="flex flex-col items-center text-green-600 text-xs font-semibold">
          <MessageCircle className="w-5 h-5 mb-1" />
          Chats
        </button>

        <button
          type="button"
          onClick={() => navigate("/wallet")}
          className="flex flex-col items-center text-gray-500 text-xs font-semibold"
        >
          <Wallet className="w-5 h-5 mb-1" />
          Pay
        </button>

        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="flex flex-col items-center text-gray-500 text-xs font-semibold"
        >
          <User className="w-5 h-5 mb-1" />
          Profile
        </button>
      </div>

      <ChatModal
        open={!!selectedChat}
        onClose={() => {
          setSelectedChat(null);
          loadDashboard();
        }}
        recipientName={selectedChat?.name || "Farmer"}
        recipientType="buyer"
        subtitle="Farmer consultation"
        threadId={selectedChat?.id}
        onMessageSent={loadDashboard}
        onChatDeleted={() => {
          setSelectedChat(null);
          loadDashboard();
        }}
      />
    </div>
  );
}