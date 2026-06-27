import {
  Mic,
  X,
  Sparkles,
  Send,
  Volume2,
  VolumeX,
  Leaf,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { assistantApi } from "../utils/api";
import { toast } from "sonner";

interface VoiceAccessibilityProps {
  open: boolean;
  onClose: () => void;
}

interface Message {
  type: "user" | "assistant";
  text: string;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function VoiceAccessibility({
  open,
  onClose,
}: VoiceAccessibilityProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typedMessage, setTypedMessage] = useState("");
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const recognitionRef = useRef<any>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && messages.length === 0) {
      const welcome =
        "Hello! I am Mkulima Smart. Tap the microphone or type your question. You can ask me about your farms, crops, activities, pests, weather, market, wallet, or orders.";

      setMessages([
        {
          type: "assistant",
          text: welcome,
        },
      ]);

      if (voiceEnabled) {
        speakText(welcome);
      }
    }
  }, [open, messages.length, voiceEnabled]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isListening, isSpeaking]);

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, []);

  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setIsSpeaking(false);
  };

  const speakText = (text: string) => {
    if (!voiceEnabled) return;

    if (!("speechSynthesis" in window)) {
      return;
    }

    stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(text);

    const lowerText = text.toLowerCase();

    const looksSwahili =
      lowerText.includes("samahani") ||
      lowerText.includes("shamba") ||
      lowerText.includes("mazao") ||
      lowerText.includes("mbolea") ||
      lowerText.includes("maji") ||
      lowerText.includes("mvua") ||
      lowerText.includes("nifanye") ||
      lowerText.includes("leo") ||
      lowerText.includes("habari");

    utterance.lang = looksSwahili ? "sw-KE" : "en-US";
    utterance.rate = 0.95;
    utterance.pitch = 1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (text: string) => {
    const cleanText = text.trim();

    if (!cleanText) {
      toast.error("Please speak or type a question first.");
      return;
    }

    stopSpeaking();

    setMessages((prev) => [
      ...prev,
      {
        type: "user",
        text: cleanText,
      },
    ]);

    setTypedMessage("");

    try {
      const response = await assistantApi.chat({
        message: cleanText,
      });

      const reply =
        response.reply ||
        response.message ||
        "I could not understand that. Please try again.";

      setMessages((prev) => [
        ...prev,
        {
          type: "assistant",
          text: reply,
        },
      ]);

      speakText(reply);
    } catch (error: any) {
      console.error("MKULIMA SMART ERROR:", error);
      toast.error(error.message || "Mkulima Smart failed to respond.");
    }
  };

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error(
        "Voice recognition is not supported in this browser. Try Chrome."
      );
      return;
    }

    stopSpeaking();

    const recognition = new SpeechRecognition();

    recognition.lang = "en-KE";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";

      if (transcript) {
        sendMessage(transcript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("VOICE RECOGNITION ERROR:", event);
      setIsListening(false);

      if (event.error === "not-allowed") {
        toast.error("Microphone permission was denied.");
      } else {
        toast.error("Could not hear clearly. Please try again.");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    setIsListening(false);
  };

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
      return;
    }

    startListening();
  };

  const handleToggleVoice = () => {
    if (voiceEnabled) {
      stopSpeaking();
      setVoiceEnabled(false);
      toast.success("Voice replies turned off.");
    } else {
      setVoiceEnabled(true);
      toast.success("Voice replies turned on.");
    }
  };

  const handleClose = () => {
    stopListening();
    stopSpeaking();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh] border border-green-100">
        <div className="bg-gradient-to-br from-green-700 via-green-600 to-emerald-500 text-white">
          <div className="flex items-center justify-between p-5 border-b border-white/20">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-sm">
                <Leaf className="w-6 h-6 text-white" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-lg">Mkulima Smart</h3>
                  <Sparkles className="w-4 h-4 text-yellow-200" />
                </div>

                <p className="text-xs text-green-50">
                  Voice farm assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleVoice}
                className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                title={voiceEnabled ? "Turn voice off" : "Turn voice on"}
              >
                {voiceEnabled ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="px-5 py-3 bg-white/10">
            <p className="text-sm text-green-50">
              Ask in English, Kiswahili, or mix both.
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-gradient-to-b from-green-50/70 to-white">
          {messages.map((message, idx) => (
            <div
              key={idx}
              className={`flex ${
                message.type === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 shadow-sm ${
                  message.type === "user"
                    ? "bg-green-600 text-white rounded-br-md"
                    : "bg-white text-gray-800 border border-green-100 rounded-bl-md"
                }`}
              >
                {message.type === "assistant" && (
                  <div className="flex items-center gap-1 mb-1 text-green-700">
                    <Leaf className="w-3.5 h-3.5" />
                    <span className="text-[11px] font-semibold">
                      Mkulima Smart
                    </span>
                  </div>
                )}

                <p className="text-sm leading-relaxed">{message.text}</p>
              </div>
            </div>
          ))}

          {isListening && (
            <div className="flex justify-start">
              <div className="bg-green-100 border border-green-200 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce delay-100" />
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-bounce delay-200" />
                  </div>

                  <span className="text-green-700 text-sm font-medium">
                    Listening...
                  </span>
                </div>
              </div>
            </div>
          )}

          {isSpeaking && (
            <div className="flex justify-start">
              <div className="bg-emerald-100 border border-emerald-200 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-emerald-600 rounded-full animate-pulse" />
                    <div className="w-2 h-2 bg-emerald-600 rounded-full animate-pulse delay-100" />
                    <div className="w-2 h-2 bg-emerald-600 rounded-full animate-pulse delay-200" />
                  </div>

                  <span className="text-emerald-700 text-sm font-medium">
                    Speaking...
                  </span>
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <div className="p-4 border-t border-green-100 bg-white space-y-3">
          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="w-full py-2.5 rounded-xl bg-red-50 text-red-600 border border-red-100 font-medium hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
            >
              <VolumeX className="w-4 h-4" />
              Stop Speaking
            </button>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={typedMessage}
              onChange={(e) => setTypedMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  sendMessage(typedMessage);
                }
              }}
              placeholder="Ask Mkulima Smart..."
              className="flex-1 px-4 py-3 rounded-xl border border-green-200 bg-green-50/40 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white"
            />

            <button
              type="button"
              onClick={() => sendMessage(typedMessage)}
              className="w-12 h-12 bg-green-600 text-white rounded-xl flex items-center justify-center hover:bg-green-700 transition-colors shadow-sm"
              title="Send"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>

          <div className="text-center">
            <p className="text-gray-500 text-sm">
              {isListening
                ? "Listening... tap mic to stop"
                : isSpeaking
                ? "Speaking... tap Stop Speaking anytime"
                : "Tap mic to speak"}
            </p>
          </div>

          <button
            type="button"
            onClick={handleVoiceInput}
            className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-xl ${
              isListening
                ? "bg-red-500 hover:bg-red-600 animate-pulse scale-110"
                : "bg-green-600 hover:bg-green-700 hover:scale-105"
            }`}
            title={isListening ? "Stop listening" : "Start speaking"}
          >
            <Mic className="w-10 h-10 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}