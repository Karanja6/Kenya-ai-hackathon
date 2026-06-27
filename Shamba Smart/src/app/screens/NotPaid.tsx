import { CreditCard, Lock, Star, Check } from "lucide-react";
import { useNavigate } from "react-router";

export default function NotPaid() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Lock Icon */}
        <div className="text-center mb-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Subscription Required
          </h1>
          <p className="text-gray-600">
            Subscribe to access all smart farming features and grow your farm!
          </p>
        </div>

        {/* Plans */}
        <div className="space-y-3 mb-6">
          {/* Basic Plan */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border-2 border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Basic Plan</h3>
                <p className="text-sm text-gray-600">Essential features</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-green-600">KSh 100</p>
                <p className="text-xs text-gray-500">per month</p>
              </div>
            </div>
            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Check className="w-4 h-4 text-green-600" />
                <span>Crop management & tracking</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Check className="w-4 h-4 text-green-600" />
                <span>Weather alerts</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Check className="w-4 h-4 text-green-600" />
                <span>Basic market access</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Check className="w-4 h-4 text-green-600" />
                <span>Up to 5 farms</span>
              </div>
            </div>
          </div>

          {/* Premium Plan */}
          <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl p-5 shadow-lg border-2 border-purple-500 relative overflow-hidden">
            <div className="absolute top-3 right-3">
              <div className="bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                <Star className="w-3 h-3" />
                POPULAR
              </div>
            </div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-bold text-white text-lg">Premium Plan</h3>
                <p className="text-sm text-purple-200">All features unlocked</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-white">KSh 300</p>
                <p className="text-xs text-purple-200">per month</p>
              </div>
            </div>
            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-yellow-400" />
                <span>Everything in Basic</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-yellow-400" />
                <span>AI pest & disease diagnosis</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-yellow-400" />
                <span>Expert consultation</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-yellow-400" />
                <span>Priority delivery service</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-yellow-400" />
                <span>Unlimited farms & crops</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-white">
                <Check className="w-4 h-4 text-yellow-400" />
                <span>Voice assistant access</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={() => navigate("/payment")}
          className="w-full py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold text-lg transition-colors shadow-lg flex items-center justify-center gap-2"
        >
          <CreditCard className="w-6 h-6" />
          Choose Your Plan
        </button>

        {/* Skip Link */}
        <button
          onClick={() => navigate("/home")}
          className="w-full mt-3 py-3 text-gray-600 hover:text-gray-800 font-medium transition-colors"
        >
          Maybe Later
        </button>
      </div>
    </div>
  );
}
