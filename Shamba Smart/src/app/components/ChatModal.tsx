import {
  X,
  Send,
  User,
  PhoneOff,
  Trash2,
  MoreVertical,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { chatApi } from "../utils/api";

type MessageSide = "me" | "them";

interface ChatMessage {
  id: string | number;
  from: MessageSide;
  text: string;
  time?: string;
  deletedForEveryone?: boolean;
}

interface ChatModalProps {
  open: boolean;
  onClose: () => void;
  recipientName: string;
  recipientType: "seller" | "buyer" | "driver" | "expert";
  subtitle?: string;
  avatarUrl?: string;
  threadId?: string | number;
  onChatDeleted?: () => void;
  onMessageSent?: () => void;
}

type ConfirmAction =
  | {
      type: "delete-chat";
      title: string;
      message: string;
    }
  | {
      type: "delete-everyone";
      title: string;
      message: string;
      messageId: string | number;
    }
  | null;

export default function ChatModal({
  open,
  onClose,
  recipientName,
  recipientType,
  subtitle,
  avatarUrl,
  threadId,
  onChatDeleted,
  onMessageSent,
}: ChatModalProps) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | number | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [confirming, setConfirming] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = useCallback(
    async (showLoader = false) => {
      if (!threadId) return;

      try {
        if (showLoader) setLoading(true);

        const res = await chatApi.getMessages(threadId);
        const mappedMessages = res.messages.map((msg: any) => ({
  id: msg.id,
  from: msg.is_mine ? "me" : "them",
  text: msg.text,
  deletedForEveryone: msg.deletedForEveryone,
  time: msg.time,
}));

        setMessages(mappedMessages);
      } catch (err) {
        console.error("LOAD CHAT MESSAGES ERROR:", err);
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [threadId]
  );

  useEffect(() => {
    if (!open || !threadId) return;

    setMessage("");
    loadMessages(true);

    const interval = setInterval(() => {
      loadMessages(false);
    }, 2500);

    return () => clearInterval(interval);
  }, [open, threadId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const handleSend = async () => {
    if (!message.trim() || !threadId || sending) return;

    try {
      setSending(true);

      await chatApi.sendMessage(threadId, message.trim());

      setMessage("");
      await loadMessages(false);

      onMessageSent?.();
    } catch (err) {
      console.error(err);
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const runConfirmAction = async () => {
    if (!confirmAction || confirming) return;

    try {
      setConfirming(true);

      if (confirmAction.type === "delete-chat") {
        if (!threadId) return;

        await chatApi.deleteChat(threadId);

        toast.success("Chat deleted");

        setConfirmAction(null);
        onClose();
        onChatDeleted?.();
      }

      if (confirmAction.type === "delete-everyone") {
        await chatApi.deleteMessageForEveryone(confirmAction.messageId);

        toast.success("Message deleted for everyone");

        setOpenMenuId(null);
        setConfirmAction(null);
        await loadMessages(false);
      }
    } catch (err) {
      console.error("CONFIRM ACTION ERROR:", err);
      toast.error("Action failed");
    } finally {
      setConfirming(false);
    }
  };

  const handleDeleteMessageForMe = async (messageId: string | number) => {
    try {
      await chatApi.deleteMessageForMe(messageId);

      toast.success("Message deleted for you");

      setOpenMenuId(null);
      await loadMessages(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete message");
    }
  };

  if (!open) return null;

  const avatarColor =
    recipientType === "buyer"
      ? "bg-purple-100 text-purple-600"
      : recipientType === "driver"
      ? "bg-blue-100 text-blue-600"
      : recipientType === "expert"
      ? "bg-yellow-100 text-yellow-700"
      : "bg-green-100 text-green-600";

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md flex flex-col max-h-[85vh] overflow-hidden">

        {/* HEADER */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-3">
            {avatarUrl ? (
              <img src={avatarUrl} className="w-10 h-10 rounded-full" />
            ) : (
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${avatarColor}`}>
                <User className="w-5 h-5" />
              </div>
            )}

            <div>
              <p className="font-semibold">{recipientName}</p>
              {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
            </div>
          </div>

          <button onClick={onClose}>
            <X />
          </button>
        </div>

        {/* MESSAGES */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
          {loading ? (
            <p className="text-center text-gray-400">Loading...</p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.from === "me" ? "justify-end" : "justify-start"}`}
              >
                <div className="relative max-w-[75%]">
                  <div
                    className={`p-3 rounded-xl ${
                      msg.from === "me"
                        ? "bg-green-600 text-white"
                        : "bg-white border"
                    }`}
                  >
                    <p className={msg.deletedForEveryone ? "italic opacity-60" : ""}>
                      {msg.text}
                    </p>
                  </div>

                  <button
                    className="absolute top-1 right-[-30px]"
                    onClick={() =>
                      setOpenMenuId(openMenuId === msg.id ? null : msg.id)
                    }
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {openMenuId === msg.id && (
                    <div className="absolute bg-white border shadow rounded w-40 right-0 mt-2 z-10">
                      <button
                        onClick={() => handleDeleteMessageForMe(msg.id)}
                        className="w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-gray-100"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete for me
                      </button>

                      {msg.from === "me" && (
                        <button
                          onClick={() =>
                            setConfirmAction({
                              type: "delete-everyone",
                              title: "Delete message?",
                              message: "This will delete for everyone",
                              messageId: msg.id,
                            })
                          }
                          className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50"
                        >
                          Delete for everyone
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* INPUT */}
        <div className="p-3 border-t flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            className="flex-1 border rounded px-3 py-2"
            placeholder="Type message..."
          />

          <button onClick={handleSend} disabled={sending}>
            <Send />
          </button>
        </div>
      </div>

      {/* CONFIRM MODAL */}
      {confirmAction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-4 rounded w-80">
            <h3 className="font-bold">{confirmAction.title}</h3>
            <p className="text-sm text-gray-600">{confirmAction.message}</p>

            <div className="flex gap-2 mt-4">
              <button onClick={() => setConfirmAction(null)}>Cancel</button>
              <button onClick={runConfirmAction} disabled={confirming}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}