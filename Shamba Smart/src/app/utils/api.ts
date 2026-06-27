import axios, { AxiosRequestConfig } from "axios";
import type { AxiosResponse, AxiosError } from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

// =======================
// STRUCTURED ERROR CLASS
// =======================
export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

// =======================
// TYPED RETRY CONFIG
// =======================
type RetryConfig = AxiosRequestConfig & { _retry?: boolean };

// =======================
// REFRESH QUEUE ITEM
// boolean resolve — deterministic signal, no silent ambiguity
// =======================
type QueueItem = {
  resolve: (value: boolean) => void;
  reject: (reason?: any) => void;
};

// =======================
// AXIOS INSTANCE
// No global Content-Type — Axios auto-detects per request.
// Critical for FormData: browser must set the multipart boundary itself.
// =======================
export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
});

// =======================
// DEV-ONLY LOGGING
// Vite strips this block entirely from production builds
// =======================
if (import.meta.env.DEV) {
  api.interceptors.request.use((config) => {
    console.debug(
      `[API →] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`,
      config.data ?? config.params ?? ""
    );
    return config;
  });

  api.interceptors.response.use(
    (response) => {
      console.debug(
        `[API ←] ${response.status} ${response.config.url}`,
        response.data
      );
      return response;
    },
    (error) => {
      console.error(
        `[API ✗] ${error.response?.status ?? "NET"} ${error.config?.url}`,
        error.response?.data ?? error.message
      );
      return Promise.reject(error);
    }
  );
}

// =======================
// REFRESH TOKEN QUEUE
// One /refresh fires at a time.
// Queued requests wait, receive explicit true/false signal, then each retries itself.
// =======================
let isRefreshing = false;
let refreshQueue: QueueItem[] = [];

function processQueue(error: any) {
  refreshQueue.forEach(({ resolve, reject }) =>
    error ? reject(error) : resolve(true)
  );
  refreshQueue = [];
}

// =======================
// SAFE CONFIG CLONE
// Axios mutates config internally — spreading produces a clean copy and
// prevents duplicated headers / stale _retry flags on retry requests.
// =======================
function cloneConfig(config: RetryConfig): RetryConfig {
  return {
    ...config,
    headers: { ...(config.headers || {}) },
  };
}

// =======================
// RESPONSE INTERCEPTOR
// Handles token refresh + retry only.
// All ApiError shaping is owned exclusively by request() below.
//
// Guards on the 401 branch:
//   1. error.config exists          — prevents crash on pure network failures
//   2. url derived safely           — prevents crash if url is undefined
//   3. !originalRequest._retry      — prevents double-retry
//   4. !url.includes("/refresh")    — prevents infinite loop if /refresh itself 401s
//   5. isRefreshing queue           — prevents race condition on concurrent 401s
// =======================
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = (error.config ?? {}) as RetryConfig;
    const url = originalRequest.url ?? "";

    // Guard: no usable config means we cannot safely retry
    if (!url) {
      return Promise.reject(error);
    }

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !url.includes("/refresh")
    ) {
      if (isRefreshing) {
        // Hold until in-flight refresh resolves, then retry with a clean clone.
        // Explicit .catch ensures failures propagate instead of silently stalling.
        return new Promise<boolean>((resolve, reject) => {
          refreshQueue.push({ resolve, reject });
        })
          .then(() => api.request(cloneConfig(originalRequest)))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Use api.request directly (not authApi.refresh) to avoid circular
        // dependency and to stay within the same axios instance + timeout config
        await api.request({ method: "POST", url: "/refresh" });
        processQueue(null);
        return api.request(cloneConfig(originalRequest));
      } catch (err) {
        // processQueue(err) guaranteed before throw — queue never leaks
        processQueue(err);
        localStorage.removeItem("user");
        window.location.href = "/login";
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    // Pass raw error through — request() owns all ApiError shaping
    return Promise.reject(error);
  }
);

// =======================
// ABORT CONTROLLER FACTORY
// Convenience export — keeps UI code clean and avoids manual boilerplate
// Usage: const { signal, abort } = createAbortController();
// =======================
export function createAbortController() {
  const controller = new AbortController();
  return { signal: controller.signal, abort: () => controller.abort() };
}

// =======================
// SINGLE REQUEST WRAPPER
// The only place ApiError is ever created.
// ERR_CANCELED covers both AbortController and CancelToken in Axios v1+.
// Cancel/abort errors re-thrown unwrapped — intentional cancellations.
// =======================
async function request<T = any>(
  config: AxiosRequestConfig & { signal?: AbortSignal | undefined }
): Promise<T> {
  try {
    const response = await api.request<T>(config);
    return response.data;
  } catch (error: any) {
    if (error?.code === "ERR_CANCELED") {
      throw error;
    }

    const status = error.response?.status ?? 0;
    const data = error.response?.data;
    const message =
      data?.message || data?.error || error.message || "Something went wrong";

    throw new ApiError(message, status, data);
  }
}

// =======================
// FARMS
// =======================
export const farmsApi = {
  getAll: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/farms", signal }),

  create: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/farms", data: payload, signal }),

  update: (farmId: string | number, payload: any, signal?: AbortSignal) =>
    request({ method: "PUT", url: `/farms/${farmId}`, data: payload, signal }),

  delete: (farmId: string | number, signal?: AbortSignal) =>
    request({ method: "DELETE", url: `/farms/${farmId}`, signal }),
};

// =======================
// AUTH
// =======================
export const authApi = {
  register: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/register", data: payload, signal }),

  login: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/login", data: payload, signal }),

  me: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/me", signal }),

  logout: (signal?: AbortSignal) =>
    request({ method: "POST", url: "/logout", signal }),

  refresh: (signal?: AbortSignal) =>
    request({ method: "POST", url: "/refresh", signal }),

  getDrivers: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/drivers", signal }),

  getDeliveryOptions: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/me/delivery-options", signal }),

  saveAddress: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/me/addresses", data: payload, signal }),

  updateAddress: (id: string | number, payload: any, signal?: AbortSignal) =>
    request({ method: "PATCH", url: `/me/addresses/${id}`, data: payload, signal }),

  setDefaultAddress: (id: string | number, signal?: AbortSignal) =>
    request({ method: "PATCH", url: `/me/addresses/${id}/default`, signal }),
};

// =======================
// CROPS
// =======================
export const cropsApi = {
  create: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/crops", data: payload, signal }),

  getByFarm: (farmId: string | number, signal?: AbortSignal) =>
    request({ method: "GET", url: `/crops/${farmId}`, signal }),

  update: (cropId: string | number, payload: any, signal?: AbortSignal) =>
    request({ method: "PUT", url: `/crops/${cropId}`, data: payload, signal }),

  delete: (cropId: string | number, signal?: AbortSignal) =>
    request({ method: "DELETE", url: `/crops/${cropId}`, signal }),
};

// =======================
// ACTIVITIES
// =======================
export const activitiesApi = {
  getByCrop: (cropId: string | number, signal?: AbortSignal) =>
    request({ method: "GET", url: `/activities/${cropId}`, signal }),

  create: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/activities", data: payload, signal }),

  update: (activityId: string | number, payload: any, signal?: AbortSignal) =>
    request({ method: "PUT", url: `/activities/${activityId}`, data: payload, signal }),

  complete: (activityId: string | number, signal?: AbortSignal) =>
    request({ method: "PATCH", url: `/activities/${activityId}/complete`, signal }),

  delete: (activityId: string | number, signal?: AbortSignal) =>
    request({ method: "DELETE", url: `/activities/${activityId}`, signal }),
};

// =======================
// CROP STATUS
// =======================
export const cropStatusApi = {
  check: (
    payload: {
      crop_id?: string | number;
      crop_name: string;
      variety?: string;
      soil_type?: string;
      days_after_planting: number;
    },
    signal?: AbortSignal
  ) => request({ method: "POST", url: "/crop-status/check", data: payload, signal }),
};

// =======================
// WEATHER
// =======================
export const weatherApi = {
  getWeather: (location: string, signal?: AbortSignal) =>
    request({ method: "GET", url: "/weather", params: { location }, signal }),
};

// =======================
// RECOMMENDATIONS
// =======================
export const recommendationApi = {
  recommend: (
    payload: {
      location?: string;
      soil_type: string;
      soil_ph: number;
      temperature: number;
      rainfall: number;
      humidity: number;
      altitude: number;
    },
    signal?: AbortSignal
  ) => request({ method: "POST", url: "/recommend", data: payload, signal }),
};

// =======================
// CONDITIONS
// =======================
export const conditionsApi = {
  check: (
    payload: {
      crop_name: string;
      variety?: string;
      soil_type?: string;
      days_after_planting: number;
    },
    signal?: AbortSignal
  ) => request({ method: "POST", url: "/conditions", data: payload, signal }),
};

// =======================
// AUTO-FILL
// =======================
export const autoFillApi = {
  fetch: (location: string, signal?: AbortSignal) =>
    request({ method: "POST", url: "/auto-fill", data: { location }, signal }),
};

// =======================
// MARKET
// =======================
export const marketApi = {
  getProducts: (
    params?: {
      category?: "buy" | "sell";
      productType?: string;
      search?: string;
    },
    signal?: AbortSignal
  ) => request({ method: "GET", url: "/market/products", params, signal }),

  createProduct: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/market/products", data: payload, signal }),

  updateProduct: (productId: string | number, payload: any, signal?: AbortSignal) =>
    request({ method: "PUT", url: `/market/products/${productId}`, data: payload, signal }),

  getProduct: (productId: string | number, signal?: AbortSignal) =>
    request({ method: "GET", url: `/market/products/${productId}`, signal }),

  deleteProduct: (productId: string | number, signal?: AbortSignal) =>
    request({ method: "DELETE", url: `/market/products/${productId}`, signal }),

  getProductFeedbacks: (productId: string | number, signal?: AbortSignal) =>
    request({ method: "GET", url: `/market/products/${productId}/feedbacks`, signal }),
};

// =======================
// ORDERS
// =======================
export const ordersApi = {
  create: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/orders", data: payload, signal }),

  getAll: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/orders", signal }),

  getSellerOrders: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/seller/orders", signal }),

  getDeliveryOrders: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/delivery/orders", signal }),

  updateStatus: (
    orderId: string | number,
    status:
      | "processing"
      | "confirmed"
      | "cancelled"
      | "out_for_delivery"
      | "delivered"
      | "delivered_pending_confirmation",
    signal?: AbortSignal
  ) => {
    const normalizedStatus =
      status === "delivered" ? "delivered_pending_confirmation" : status;

    const isDriverStatus =
      normalizedStatus === "out_for_delivery" ||
      normalizedStatus === "delivered_pending_confirmation";

    return request({
      method: "PATCH",
      url: isDriverStatus
        ? `/orders/${orderId}/driver-status`
        : `/orders/${orderId}/status`,
      data: { status: normalizedStatus },
      signal,
    });
  },

  requestDelivery: (
    orderId: string | number,
    payload: { driver_email: string },
    signal?: AbortSignal
  ) =>
    request({
      method: "PATCH",
      url: `/orders/${orderId}/request-delivery`,
      data: payload,
      signal,
    }),

  acceptDelivery: (orderId: string | number, signal?: AbortSignal) =>
    request({ method: "PATCH", url: `/orders/${orderId}/accept-delivery`, signal }),

  updateDeliveryStatus: (
    orderId: string | number,
    deliveryStatus: "picked_up" | "out_for_delivery" | "arrived",
    signal?: AbortSignal
  ) =>
    request({
      method: "PATCH",
      url: `/orders/${orderId}/delivery-status`,
      data: { delivery_status: deliveryStatus },
      signal,
    }),

  confirmDelivery: (
    orderId: string | number,
    payload: {
      buyer_feedback?: string;
      buyer_rating?: number | null;
      driver_rating?: number | null;
      seller_rating?: number | null;
      product_feedbacks?: Array<{
        product_id: string | number;
        rating?: number | null;
        feedback?: string;
      }>;
    },
    signal?: AbortSignal
  ) =>
    request({
      method: "PATCH",
      url: `/orders/${orderId}/confirm-delivery`,
      data: payload,
      signal,
    }),

  reportIssue: (
    orderId: string | number,
    payload: { issue_type: string; issue_description: string },
    signal?: AbortSignal
  ) =>
    request({
      method: "PATCH",
      url: `/orders/${orderId}/report-issue`,
      data: payload,
      signal,
    }),

  confirmReceived: (
    orderId: string | number,
    payload: { buyer_feedback?: string; buyer_rating?: number },
    signal?: AbortSignal
  ) =>
    request({
      method: "PATCH",
      url: `/orders/${orderId}/confirm-received`,
      data: payload,
      signal,
    }),
};

// =======================
// WALLET
// =======================
export const walletApi = {
  get: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/wallet", signal }),

  topUp: (amount: number, signal?: AbortSignal) =>
    request({ method: "POST", url: "/wallet/topup", data: { amount }, signal }),

  withdraw: (amount: number, signal?: AbortSignal) =>
    request({ method: "POST", url: "/wallet/withdraw", data: { amount }, signal }),

  pay: (amount: number, signal?: AbortSignal) =>
    request({ method: "POST", url: "/wallet/pay", data: { amount }, signal }),

  driverPayout: (signal?: AbortSignal) =>
    request({ method: "POST", url: "/wallet/driver-payout", signal }),
};

// =======================
// CHAT
// =======================
export const chatApi = {
  getChats: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/chats", signal }),

  createChat: (payload: any, signal?: AbortSignal) =>
    request({ method: "POST", url: "/chats", data: payload, signal }),

  getMessages: (chatId: string | number, signal?: AbortSignal) =>
    request({ method: "GET", url: `/chats/${chatId}/messages`, signal }),

  sendMessage: (chatId: string | number, message: string, signal?: AbortSignal) =>
    request({
      method: "POST",
      url: `/chats/${chatId}/messages`,
      data: { message },
      signal,
    }),

  deleteChat: (chatId: string | number, signal?: AbortSignal) =>
    request({ method: "DELETE", url: `/chats/${chatId}`, signal }),

  deleteMessageForMe: (messageId: string | number, signal?: AbortSignal) =>
    request({
      method: "PATCH",
      url: `/chats/messages/${messageId}/delete-for-me`,
      signal,
    }),

  deleteMessageForEveryone: (messageId: string | number, signal?: AbortSignal) =>
    request({
      method: "PATCH",
      url: `/chats/messages/${messageId}/delete-for-everyone`,
      signal,
    }),
};

// =======================
// SUBSCRIPTION
// =======================
export const subscriptionApi = {
  getCurrent: (signal?: AbortSignal) =>
    request({ method: "GET", url: "/subscription/current", signal }),

  activate: (
    payload: {
      plan: "basic" | "premium";
      billing: "monthly" | "annual";
      amount: number;
      paymentMethod: string;
    },
    signal?: AbortSignal
  ) =>
    request({ method: "POST", url: "/subscription/activate", data: payload, signal }),
};

// =======================
// EXPERTS
// =======================
export const expertsApi = {
  getAll: (
    params?: { location?: string; specialty?: string },
    signal?: AbortSignal
  ) => {
    const filteredParams = Object.fromEntries(
      Object.entries(params ?? {}).filter(
        ([_, v]) => v !== undefined && v !== "" && v !== "all"
      )
    );

    return request({ method: "GET", url: "/experts", params: filteredParams, signal });
  },

  startChat: (expertId: string | number, signal?: AbortSignal) =>
    request({ method: "POST", url: `/experts/${expertId}/chat`, signal }),
};

// =======================
// CHATBOT
// =======================
export const chatbotApi = {
  ask: (message: string, language: string = "en", signal?: AbortSignal) =>
    request({ method: "POST", url: "/chatbot", data: { message, language }, signal }),
};

// =======================
// DIAGNOSIS (multipart/form-data)
// No Content-Type header set — browser auto-sets multipart boundary from FormData
// =======================
export const diagnosisApi = {
  analyze: (
    payload: { description: string; image?: File | null },
    signal?: AbortSignal
  ) => {
    const formData = new FormData();
    formData.append("description", payload.description || "");
    if (payload.image) {
      formData.append("image", payload.image);
    }

    return request({
      method: "POST",
      url: "/diagnosis/analyze",
      data: formData,
      signal,
    });
  },
};

// =======================
// ASSISTANT
// =======================
export const assistantApi = {
  chat: (payload: { message: string }, signal?: AbortSignal) =>
    request({ method: "POST", url: "/assistant/chat", data: payload, signal }),
};

// =======================
// FEEDBACK
// =======================
export const feedbackApi = {
  submit: (
    payload: {
      order_id?: string | number;
      rating: number;
      comment?: string;
    },
    signal?: AbortSignal
  ) => request({ method: "POST", url: "/feedback", data: payload, signal }),
};
export const plannerApi = {
  getDailyPlan: (
    farmerId: string | number,
    signal?: AbortSignal
  ) =>
    request({
      method: "GET",
      url: `/planner/${farmerId}`,
      signal,
    }),
};