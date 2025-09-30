import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

interface Trade {
  id: number;
  symbol: string;
  quantity: number;
  price: number;
  total: number;
  created_at: string;
}

export default function Trades() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrades = async () => {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          navigate("/login");
          return;
        }

        const { data, error } = await supabase
          .from("trades")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setTrades(data || []);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Error loading trades");
      } finally {
        setLoading(false);
      }
    };

    fetchTrades();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-emerald-500 mb-6">Your Trades</h1>
      {trades.length === 0 ? (
        <p className="text-gray-400">No trades yet. Add some from your Dashboard!</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-navy-900 border border-emerald-500/20 rounded-lg">
            <thead>
              <tr className="bg-navy-800">
                <th className="py-3 px-4 text-left text-gray-300">Symbol</th>
                <th className="py-3 px-4 text-left text-gray-300">Quantity</th>
                <th className="py-3 px-4 text-left text-gray-300">Price</th>
                <th className="py-3 px-4 text-left text-gray-300">Total</th>
                <th className="py-3 px-4 text-left text-gray-300">Date</th>
              </tr>
            </thead>
            <tbody>
              {trades.map((trade) => (
                <tr key={trade.id} className="border-t border-emerald-500/10 hover:bg-navy-800">
                  <td className="py-2 px-4 text-white">{trade.symbol}</td>
                  <td className="py-2 px-4 text-white">{trade.quantity}</td>
                  <td className="py-2 px-4 text-white">${trade.price.toFixed(2)}</td>
                  <td className="py-2 px-4 text-white">${trade.total.toFixed(2)}</td>
                  <td className="py-2 px-4 text-gray-400">
                    {new Date(trade.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
