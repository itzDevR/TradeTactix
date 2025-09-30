import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import CountUp from "react-countup";
import { LineChart, BarChart2, TrendingUp, Settings, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";

interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
}

interface Trade {
  id: number;
  symbol: string;
  quantity: number;
  price: number;
  total: number;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [activeTrades, setActiveTrades] = useState(0);
  const [totalProfit, setTotalProfit] = useState(0);

  // Trade form
  const [selectedStock, setSelectedStock] = useState("");
  const [quantity, setQuantity] = useState<number>(0);
  const [price, setPrice] = useState<number>(0);

  // Load profile
  useEffect(() => {
    const getProfile = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        navigate("/login");
        return;
      }
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (profileData) setProfile(profileData);
    };
    getProfile();
  }, [navigate]);

  // Load trades
  // Load trades
    // Load trades
  const loadTrades = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from("trades")
      .select("*")
      .eq("user_id", user.id);

    if (!error && data) {
      setTrades(data);
      setActiveTrades(data.length);
      const total = data.reduce((sum, t) => sum + Number(t.total), 0);
      setPortfolioValue(total);

      // Profit starts only when user has trades
      if (total > 0) {
        setTotalProfit(0); // reset when new trades are added
      } else {
        setTotalProfit(0); // no trades, profit stays 0
      }
    }
  };

  // Animate profit (small random fluctuation, only if portfolio > 0)
  useEffect(() => {
    const interval = setInterval(() => {
      if (portfolioValue > 0) {
        setTotalProfit((prev) => {
          // random change between -10 and +10
          const change = Math.floor(Math.random() * 21) - 10;
          return prev + change;
        });
      }
    }, 5000); // 120,000 ms = 2 minutes

    return () => clearInterval(interval);
  }, [portfolioValue]);



  useEffect(() => {
    loadTrades();
  }, []);

  // Animate profit (small random fluctuation)
   // Animate profit (small random fluctuation, only if portfolio > 0)
  useEffect(() => {
    const interval = setInterval(() => {
      if (portfolioValue > 0) {
        setTotalProfit((prev) => {
          // random change between -10 and +10
          const change = Math.floor(Math.random() * 21) - 10;
          return prev + change;
        });
      }
    }, 120_000); // 60,000 ms = 1 minute

    return () => clearInterval(interval);
  }, [portfolioValue]);


  // Fetch live stock price
  const fetchPrice = async (symbol: string) => {
    try {
      const res = await fetch(
        `https://api.twelvedata.com/price?symbol=${symbol}&apikey=0724ea90efcd432b97a3c822ebd2d243`
      );
      const data = await res.json();
      if (data.price) setPrice(parseFloat(data.price));
      else toast.error("Failed to fetch live price");
    } catch {
      toast.error("Error fetching stock price");
    }
  };

  // Add trade
  const handleAddTrade = async () => {
    if (!selectedStock || !quantity || !price) {
      toast.error("Please select stock and quantity");
      return;
    }
    const total = price * quantity;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Please login first");
        navigate("/login");
        return;
      }

      const { error } = await supabase.from("trades").insert([
        { user_id: user.id, symbol: selectedStock, quantity, price, total },
      ]);
      if (error) throw error;

      toast.success("Trade added successfully!");
      setSelectedStock("");
      setQuantity(0);
      setPrice(0);
      loadTrades();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error saving trade");
    }
  };

  // TradingView charts
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/tv.js";
    script.async = true;
    script.onload = () => {
      new (window as any).TradingView.widget({
        container_id: "tradingview_chart_aapl",
        width: "100%",
        height: "400px",
        symbol: "NASDAQ:AAPL",
        interval: "D",
        timezone: "Etc/UTC",
        theme: "dark",
        style: "1",
        locale: "en",
        toolbar_bg: "#0F172A",
        enable_publishing: false,
        allow_symbol_change: true,
        details: true,
        studies: ["MACD@tv-basicstudies", "RSI@tv-basicstudies", "EMA@tv-basicstudies"],
      });

      new (window as any).TradingView.widget({
        container_id: "tradingview_chart_goog",
        width: "100%",
        height: "400px",
        symbol: "NASDAQ:GOOG",
        interval: "D",
        timezone: "Etc/UTC",
        theme: "dark",
        style: "1",
        locale: "en",
        toolbar_bg: "#0F172A",
        enable_publishing: false,
        allow_symbol_change: true,
        details: true,
        studies: ["MACD@tv-basicstudies", "RSI@tv-basicstudies", "EMA@tv-basicstudies"],
      });
    };
    document.body.appendChild(script);
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-emerald-500">
          Welcome, {profile?.full_name || "Trader"}
        </h1>
        <div className="flex items-center space-x-4">
          <button onClick={() => navigate("/settings")} className="p-2 text-gray-400 hover:text-emerald-500">
            <Settings className="h-6 w-6" />
          </button>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              navigate("/login");
              toast.success("Logged out successfully");
            }}
            className="p-2 text-gray-400 hover:text-emerald-500"
          >
            <LogOut className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <motion.div className="bg-navy-900 p-6 rounded-xl border border-emerald-500/20">
          <p className="text-gray-400">Portfolio Value</p>
          <h3 className="text-2xl font-bold text-emerald-500">
            $<CountUp end={portfolioValue} duration={2.5} separator="," />
          </h3>
        </motion.div>

        <motion.div className="bg-navy-900 p-6 rounded-xl border border-emerald-500/20">
          <p className="text-gray-400">Active Trades</p>
          <h3 className="text-2xl font-bold text-emerald-500">
            <CountUp end={activeTrades} duration={2} />
          </h3>
        </motion.div>

        <motion.div className="bg-navy-900 p-6 rounded-xl border border-emerald-500/20">
          <p className="text-gray-400">Total Profit</p>
          <h3 className="text-2xl font-bold text-emerald-500">
            +$<CountUp end={totalProfit} duration={1.2} separator="," />
          </h3>
        </motion.div>
      </div>

      {/* Trade Calculator */}
      <div className="bg-navy-900 p-6 rounded-xl border border-emerald-500/20 mb-8">
        <h2 className="text-xl font-bold text-gray-300 mb-4">Add Trade</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <select
            value={selectedStock}
            onChange={(e) => {
              setSelectedStock(e.target.value);
              fetchPrice(e.target.value);
            }}
            className="bg-navy-800 border border-emerald-500/20 rounded-lg px-4 py-2 text-white"
          >
            <option value="">Select Stock</option>
            <option value="AAPL">Apple (AAPL)</option>
            <option value="GOOG">Google (GOOG)</option>
          </select>

          <input
            type="number"
            placeholder="Quantity"
            value={quantity || ""}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="bg-navy-800 border border-emerald-500/20 rounded-lg px-4 py-2 text-white"
          />

          <input
            type="text"
            value={price || ""}
            readOnly
            placeholder="Live Price"
            className="bg-navy-800 border border-emerald-500/20 rounded-lg px-4 py-2 text-white"
          />

          <button
            onClick={handleAddTrade}
            className="bg-emerald-500 text-navy-900 px-4 py-2 rounded-lg hover:bg-emerald-600 font-semibold"
          >
            Add Trade
          </button>
        </div>

        <p className="mt-4 text-gray-300">
          Total Investment:{" "}
          <span className="text-emerald-500 font-bold">${(price * quantity) || 0}</span>
        </p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-navy-900 p-6 rounded-xl border border-emerald-500/20">
          <h2 className="text-lg font-semibold text-gray-300 mb-4">AAPL Stock Chart</h2>
          <div id="tradingview_chart_aapl" className="h-96"></div>
        </div>
        <div className="bg-navy-900 p-6 rounded-xl border border-emerald-500/20">
          <h2 className="text-lg font-semibold text-gray-300 mb-4">GOOG Stock Chart</h2>
          <div id="tradingview_chart_goog" className="h-96"></div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
