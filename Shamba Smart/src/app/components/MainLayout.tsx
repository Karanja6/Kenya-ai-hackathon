import { Outlet, Link, useLocation } from "react-router";
import {
  Home,
  Bug,
  MessageCircleQuestion,
  MessageCircle,
  Bell,
  Settings,
  Mic,
  ClipboardCheck,
} from "lucide-react";
import { useState } from "react";

import Chatbot from "./Chatbot";
import VoiceAccessibility from "./VoiceAccessibility";

export default function MainLayout() {
  const location = useLocation();

  const [chatOpen, setChatOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(4);

  const handleClearNotifications = () => {
    setNotificationCount(0);
  };

  const navItems = [
    { path: "/home", icon: Home, label: "Home" },
    { path: "/farms", icon: ClipboardCheck, label: "Evaluate" },

    // CENTER ACTION (NOT A ROUTE)
    { path: "#", icon: Mic, label: "Ask AI", center: true },

    { path: "/diagnosis", icon: Bug, label: "Diagnosis" },
    { path: "/advice", icon: MessageCircleQuestion, label: "Advice" },
  ];

  const handleCenterAction = (e: React.MouseEvent) => {
    e.preventDefault();
    setVoiceOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      
      {/* TOP BAR */}
      <div className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-30">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-end gap-3">
          
          <Link
            to="/notifications"
            onClick={handleClearNotifications}
            className="relative w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <Bell className="w-5 h-5 text-gray-700" />

            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {notificationCount}
              </span>
            )}
          </Link>

          <Link
            to="/settings"
            className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <Settings className="w-5 h-5 text-gray-700" />
          </Link>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <main className="max-w-md mx-auto pt-14">
        <Outlet />
      </main>

      {/* BOTTOM NAV */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40">
        <div className="max-w-md mx-auto">
          
          <div className="grid grid-cols-5 px-2 py-2">

            {navItems.map((item, index) => {
              const Icon = item.icon;

              const isActive =
                location.pathname === item.path ||
                location.pathname.startsWith(`${item.path}/`);

              const isCenter = item.center;

              return (
                <div key={index} className="flex justify-center">
                  
                  {/* CENTER MIC BUTTON */}
                  {isCenter ? (
                    <button
                      onClick={handleCenterAction}
                      className="flex flex-col items-center justify-center"
                    >
                      <div
  className="
    flex items-center justify-center
    w-10 h-10 rounded-full
    bg-green-600 text-white
    hover:bg-green-700 transition-all
  "
>
  <Icon className="w-5 h-5" />
</div>

<span className="text-[10px] mt-1 font-medium text-green-600">
  {item.label}
</span>
                    </button>
                  ) : (
                    <Link
                      to={item.path}
                      className="flex flex-col items-center justify-center"
                    >
                      <div
                        className={`
                          flex items-center justify-center
                          w-10 h-10 rounded-full transition-all
                          ${
                            isActive
                              ? "bg-green-100 text-green-600"
                              : "text-gray-500"
                          }
                        `}
                      >
                        <Icon className="w-5 h-5" />
                      </div>

                      <span
                        className={`text-[10px] mt-1 font-medium ${
                          isActive ? "text-green-600" : "text-gray-500"
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  )}
                </div>
              );
            })}

          </div>
        </div>
      </nav>

      {/* CHATBOT FLOAT */}
      <button
        type="button"
        onClick={() => setChatOpen(true)}
        className="
          fixed bottom-24 right-4 z-50
          w-14 h-14 bg-green-600 hover:bg-green-700
          text-white rounded-full shadow-lg
          flex items-center justify-center
          transition-all hover:scale-110 active:scale-95
        "
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      {/* MODALS */}
      <Chatbot open={chatOpen} onClose={() => setChatOpen(false)} />

      <VoiceAccessibility
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
      />
    </div>
  );
}