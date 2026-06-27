import { createBrowserRouter, Navigate } from "react-router";

import Register from "./screens/Register";
import Login from "./screens/Login";
import Home from "./screens/Home";
import Evaluate from "./screens/Evaluate";
import CropDetails from "./screens/CropDetails";
import Diagnosis from "./screens/Diagnosis";
import Advice from "./screens/Advice";
import Market from "./screens/Market";
import News from "./screens/News";
import Settings from "./screens/Settings";
import Notifications from "./screens/Notifications";
import Farms from "./screens/Farms";
import Payment from "./screens/Payment";
import Delivery from "./screens/Delivery";
import DeliveryService from "./screens/DeliveryService";
import DriverDashboard from "./screens/DriverDashboard";
import NotPaid from "./screens/NotPaid";
import Cart from "./screens/Cart";
import Checkout from "./screens/Checkout";
import Orders from "./screens/Orders";
import Wallet from "./screens/Wallet";
import DriverWallet from "./screens/DriverWallet";
import Chats from "./screens/Chats";
import SellerRecords from "./screens/SellerRecords";
import SellerOrders from "./screens/SellerOrders";
import DeliveryPersonnel from "./screens/DeliveryPersonnel";
import DriverOrders from "./screens/DriverOrders";
import ExpertDashboard from "./screens/ExpertDashboard";
import MainLayout from "./components/MainLayout";

const FEATURES = {
  market: false,
  news: true,
};

export const router = createBrowserRouter([
  { path: "/", element: <Register /> },
  { path: "/register", element: <Register /> },
  { path: "/login", element: <Login /> },
  { path: "/not-paid", element: <NotPaid /> },

  // DRIVER ROUTES
  { path: "/driver", element: <DriverDashboard /> },
  { path: "/driver-dashboard", element: <DriverDashboard /> },
  { path: "/driver-orders", element: <DriverOrders /> },
  { path: "/driver-wallet", element: <DriverWallet /> },

  // EXPERT ROUTES
  { path: "/expert", element: <ExpertDashboard /> },
  { path: "/expert-dashboard", element: <ExpertDashboard /> },

  {
    element: <MainLayout />,
    children: [
      { path: "/home", element: <Home /> },
      { path: "/farms", element: <Farms /> },
      { path: "/evaluate", element: <Evaluate /> },
      { path: "/evaluate/:cropId", element: <CropDetails /> },
      { path: "/diagnosis", element: <Diagnosis /> },
      { path: "/advice", element: <Advice /> },

      // 🔐 MARKET BLOCKED PROPERLY
      {
        path: "/market",
        element: FEATURES.market ? (
          <Market />
        ) : (
          <Navigate to="/home" replace />
        ),
      },

      // NEWS (optional toggle)
      {
        path: "/news",
        element: FEATURES.news ? <News /> : <Navigate to="/home" replace />,
      },

      { path: "/payment", element: <Payment /> },
      { path: "/delivery", element: <Delivery /> },
      { path: "/delivery-service", element: <DeliveryService /> },
      { path: "/settings", element: <Settings /> },
      { path: "/notifications", element: <Notifications /> },
      { path: "/cart", element: <Cart /> },
      { path: "/checkout", element: <Checkout /> },
      { path: "/orders", element: <Orders /> },
      { path: "/wallet", element: <Wallet /> },
      { path: "/chats", element: <Chats /> },
      { path: "/seller-records", element: <SellerRecords /> },
      { path: "/seller-records/:productId", element: <SellerRecords /> },
      { path: "/seller-orders", element: <SellerOrders /> },
      { path: "/delivery-personnel", element: <DeliveryPersonnel /> },
    ],
  },

  { path: "*", element: <Register /> },
]);