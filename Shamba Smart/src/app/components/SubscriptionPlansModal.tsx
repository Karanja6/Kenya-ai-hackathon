import { X, Star, Check, CheckCircle2, ArrowUpCircle } from "lucide-react";

type Plan = "basic" | "premium";
type Billing = "monthly" | "annual";

interface Subscription {
  plan: Plan;
  billing?: Billing;
  amount?: number;
  dueDate?: string;
}

interface SubscriptionPlansModalProps {
  open: boolean;
  onClose: () => void;
  selectedPlan: Plan | null;
  selectedBilling: Billing;
  currentSubscription?: Subscription | null;
  onSelectBilling: (billing: Billing) => void;
  onSelectPlan: (plan: Plan) => void;
}

const plans = {
  basic: {
    name: "Basic Plan",
    description: "Essential farming features",
    monthly: 100,
    features: [
      "Crop management & tracking",
      "Weather alerts",
      "Basic market access",
    ],
  },
  premium: {
    name: "Premium Plan",
    description: "All features unlocked",
    monthly: 300,
    features: [
      "Everything in Basic",
      "AI pest & disease diagnosis",
      "Expert consultation",
      "Unlimited farms & crops",
    ],
  },
};

export default function SubscriptionPlansModal({
  open,
  onClose,
  selectedPlan,
  selectedBilling,
  currentSubscription,
  onSelectBilling,
  onSelectPlan,
}: SubscriptionPlansModalProps) {
  if (!open) return null;

  const getFullPrice = (plan: Plan) => {
    const monthlyPrice = plans[plan].monthly;

    if (selectedBilling === "monthly") return monthlyPrice;

    return monthlyPrice * 12 * 0.9;
  };

  const getPriceLabel = (plan: Plan) => {
    return `KSh ${getFullPrice(plan).toLocaleString()}`;
  };

  const getRemainingAmount = (plan: Plan) => {
    const fullPrice = getFullPrice(plan);

    if (!currentSubscription) return fullPrice;

    const paidAmount = currentSubscription.amount || 0;
    const samePlan =
      currentSubscription.plan === plan &&
      (currentSubscription.billing || "monthly") === selectedBilling;

    if (samePlan) return 0;

    const remaining = fullPrice - paidAmount;

    return remaining > 0 ? remaining : 0;
  };

  const isSubscribedPlan = (plan: Plan) => {
    return (
      currentSubscription?.plan === plan &&
      (currentSubscription?.billing || "monthly") === selectedBilling
    );
  };

  const isUpgrade = (plan: Plan) => {
    return !!currentSubscription && !isSubscribedPlan(plan);
  };

  const handlePlanClick = (plan: Plan) => {
    if (isSubscribedPlan(plan)) return;
    onSelectPlan(plan);
  };

  const getButtonBadge = (plan: Plan) => {
    if (isSubscribedPlan(plan)) return "SUBSCRIBED";
    if (isUpgrade(plan)) return "UPGRADE";
    return plan === "premium" ? "POPULAR" : "";
  };

  const renderPlanBadge = (plan: Plan) => {
    const badge = getButtonBadge(plan);

    if (!badge) return null;

    if (badge === "SUBSCRIBED") {
      return (
        <div className="bg-green-600 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          SUBSCRIBED
        </div>
      );
    }

    if (badge === "UPGRADE") {
      return (
        <div className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
          <ArrowUpCircle className="w-3 h-3" />
          UPGRADE
        </div>
      );
    }

    return (
      <div className="bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
        <Star className="w-3 h-3" />
        POPULAR
      </div>
    );
  };

  const PlanPrice = ({ plan, light }: { plan: Plan; light?: boolean }) => {
    const remainingAmount = getRemainingAmount(plan);

    return (
      <div className="text-right">
        <p
          className={`text-2xl font-bold ${
            light ? "text-white" : "text-green-600"
          }`}
        >
          {remainingAmount === 0
            ? "Subscribed"
            : `KSh ${remainingAmount.toLocaleString()}`}
        </p>

        <p
          className={`text-xs ${
            light ? "text-purple-100" : "text-gray-500"
          }`}
        >
          {remainingAmount === 0
            ? "active plan"
            : currentSubscription
            ? "remaining amount"
            : selectedBilling === "monthly"
            ? "per month"
            : "per year"}
        </p>

        {remainingAmount > 0 && currentSubscription && (
          <p
            className={`text-xs mt-1 ${
              light ? "text-purple-100" : "text-gray-500"
            }`}
          >
            Full price: {getPriceLabel(plan)}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="sticky top-0 z-10 bg-white p-5 border-b flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-gray-900">
              Choose Subscription
            </h3>

            <p className="text-sm text-gray-600">
              Annual billing gives you 10% off
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="bg-gray-100 rounded-2xl p-1 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => onSelectBilling("monthly")}
              className={`py-3 rounded-xl font-semibold ${
                selectedBilling === "monthly"
                  ? "bg-white text-green-700 shadow-sm"
                  : "text-gray-600"
              }`}
            >
              Monthly
            </button>

            <button
              type="button"
              onClick={() => onSelectBilling("annual")}
              className={`py-3 rounded-xl font-semibold ${
                selectedBilling === "annual"
                  ? "bg-white text-green-700 shadow-sm"
                  : "text-gray-600"
              }`}
            >
              Annual -10%
            </button>
          </div>

          <button
            type="button"
            onClick={() => handlePlanClick("basic")}
            disabled={isSubscribedPlan("basic")}
            className={`w-full text-left rounded-2xl p-5 shadow-sm border-2 transition-all relative ${
              isSubscribedPlan("basic")
                ? "border-green-600 bg-green-50 cursor-not-allowed"
                : selectedPlan === "basic"
                ? "border-green-600 bg-green-50"
                : "bg-white border-gray-200 hover:border-gray-300"
            }`}
          >
            <div className="absolute top-3 right-3">
              {renderPlanBadge("basic")}
            </div>

            <div className="flex items-center justify-between mb-3 pr-20">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">
                  {plans.basic.name}
                </h3>

                <p className="text-sm text-gray-600">
                  {plans.basic.description}
                </p>
              </div>

              <PlanPrice plan="basic" />
            </div>

            <div className="space-y-1">
              {plans.basic.features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-center gap-2 text-sm text-gray-700"
                >
                  <Check className="w-4 h-4 text-green-600" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handlePlanClick("premium")}
            disabled={isSubscribedPlan("premium")}
            className={`w-full text-left rounded-2xl p-5 shadow-lg border-2 transition-all relative ${
              isSubscribedPlan("premium")
                ? "bg-gradient-to-br from-green-600 to-green-700 border-green-500 cursor-not-allowed"
                : selectedPlan === "premium"
                ? "bg-gradient-to-br from-purple-600 to-purple-700 border-yellow-400 scale-[1.02]"
                : "bg-gradient-to-br from-purple-600 to-purple-700 border-purple-500"
            }`}
          >
            <div className="absolute top-3 right-3">
              {renderPlanBadge("premium")}
            </div>

            <div className="flex items-center justify-between mb-3 pr-20">
              <div>
                <h3 className="font-bold text-white text-lg">
                  {plans.premium.name}
                </h3>

                <p className="text-sm text-purple-100">
                  {plans.premium.description}
                </p>
              </div>

              <PlanPrice plan="premium" light />
            </div>

            <div className="space-y-1">
              {plans.premium.features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-center gap-2 text-sm text-white"
                >
                  <Check className="w-4 h-4 text-yellow-400" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}