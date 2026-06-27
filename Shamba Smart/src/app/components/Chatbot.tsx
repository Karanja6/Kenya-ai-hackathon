import { X, Send, Loader2, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { chatbotApi } from "../utils/api";

interface ChatbotProps {
  open: boolean;
  onClose: () => void;
}

interface Message {
  type: "bot" | "user";
  text: string;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  sw: "Kiswahili",
  ki: "Gĩkũyũ",
  kam: "Kikamba",
  luo: "Dholuo",
  guz: "Ekegusii",
  luy: "Luluhya",
  mer: "Kĩmĩrũ",
};

const WELCOME_MESSAGES: Record<string, string> = {
  en: "Hello! 👋 I'm your Shamba Smart farming assistant. How can I help you today?",
  sw: "Jambo! 👋 Mimi ni msaidizi wako wa kilimo wa Shamba Smart. Naweza kukusaidia vipi leo?",
  ki: "Wĩ mwega! 👋 Nĩ niĩ mũteithia waku wa ũrĩmi wa Shamba Smart. Nĩngũgũteithia atĩa ũmũthĩ?",
  kam: "Wi mwega! 👋 Nĩ mũteithia waku wa kilimo wa Shamba Smart. Ningũkũteithya ata ũmũnthĩ?",
  luo: "Misawa! 👋 An jatich mari mar puodho e Shamba Smart. Ere kaka anyalo konyi kawuono?",
  guz: "Bwakire! 👋 Nche nindoreeti yaye yobokoreri bwa Shamba Smart. Ningokogetechia naki rero?",
  luy: "Mulembe! 👋 Ndi omukhonyi wo mu ulimi wa Shamba Smart. Ningakhuonia nitya leero?",
  mer: "Muga! 👋 Ni mũteithia waku wa ũrimi wa Shamba Smart. Ningũgũteithia atia ũmũnthĩ?",
};

export default function Chatbot({ open, onClose }: ChatbotProps) {
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedLanguage = localStorage.getItem("appLanguage") || "en";
    setLanguage(savedLanguage);

    setMessages([
      {
        type: "bot",
        text: WELCOME_MESSAGES[savedLanguage] || WELCOME_MESSAGES.en,
      },
    ]);
  }, [open]);

  useEffect(() => {
    if (!messagesContainerRef.current) return;

    messagesContainerRef.current.scrollTop =
      messagesContainerRef.current.scrollHeight;
  }, [messages, loading, open]);

  const handleSend = async () => {
    const question = input.trim();

    if (!question || loading) return;

    setMessages((prev) => [...prev, { type: "user", text: question }]);
    setInput("");
    setLoading(true);

    try {
      const response = await chatbotApi.ask(question, language);

      setMessages((prev) => [
        ...prev,
        {
          type: "bot",
          text: response.reply || "I could not get a response right now.",
        },
      ]);
    } catch (error: any) {
      setMessages((prev) => [
        ...prev,
        {
          type: "bot",
          text:
            language === "sw"
              ? "Samahani, siwezi kujibu kwa sasa. Tafadhali jaribu tena."
              : error.message ||
                "Sorry, I could not respond right now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const thinkingText = language === "sw" ? "Nafikiria..." : "Thinking...";
  const placeholder =
    language === "sw" ? "Andika swali lako..." : "Type your question...";

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-md h-[80vh] sm:h-[600px] rounded-t-3xl sm:rounded-2xl flex flex-col shadow-2xl">
        <div className="bg-green-600 text-white p-4 rounded-t-3xl sm:rounded-t-2xl flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Farming Assistant</h3>
            <p className="text-sm text-green-100 flex items-center gap-1">
              <Globe className="w-4 h-4" />
              {LANGUAGE_NAMES[language] || "English"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${
                msg.type === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[80%] p-3 rounded-2xl whitespace-pre-wrap ${
                  msg.type === "user"
                    ? "bg-green-600 text-white rounded-br-none"
                    : "bg-gray-100 text-gray-800 rounded-bl-none"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 text-gray-700 p-3 rounded-2xl rounded-bl-none flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {thinkingText}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder={placeholder}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500"
            />

            <button
              type="button"
              onClick={handleSend}
              disabled={loading}
              className="w-12 h-12 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-full flex items-center justify-center"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}