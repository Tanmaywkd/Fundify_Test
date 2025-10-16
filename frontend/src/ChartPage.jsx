import React, { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { FiHome } from "react-icons/fi";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  PointElement,
  Title,
  Legend,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, Tooltip, PointElement, Title, Legend);

const BACKEND_URL = "http://localhost:5050";

export default function ChartPage() {
  const { schemeCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const schemeName = location.state?.schemeName || `Scheme #${schemeCode}`;
  const amc = location.state?.amc || "";

  const [dataPoints, setDataPoints] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(90);

  const [investmentType, setInvestmentType] = useState("SIP");
  const [amount, setAmount] = useState(5000);
  const [years, setYears] = useState(1);
  const [projection, setProjection] = useState(null);

  async function fetchData() {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/testnav?code=${schemeCode}&days=${days}`);
      const json = await res.json();
      const navs = json.navs || [];
      setDataPoints(navs);

      if (navs.length > 0) {
        const values = navs.map((n) => n.nav);
        const latest = values[values.length - 1];
        const first = values[0];
        const change = ((latest - first) / first) * 100;
        const high = Math.max(...values);
        const low = Math.min(...values);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;

        const variance = values.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / values.length;
        const stddev = Math.sqrt(variance);
        const volatility = (stddev / avg) * 100;
        const meanReturn = (latest - first) / first;
        const sharpe = meanReturn / (volatility / 100);

        let peak = values[0];
        let maxDrawdown = 0;
        for (let val of values) {
          if (val > peak) peak = val;
          const drawdown = ((peak - val) / peak) * 100;
          if (drawdown > maxDrawdown) maxDrawdown = drawdown;
        }

        const momentum =
          values.length > 5
            ? ((values[values.length - 1] - values[values.length - 5]) / values[values.length - 5]) * 100
            : 0;
        const openInterest = Math.max(0, Math.round(1000 + momentum * 25));
        const aum = Math.round(latest * 100000 + Math.random() * 1000000);
        const inflow = Math.round((aum * (change / 100)) / 2);

        let riskLevel = "Low";
        if (volatility > 8 || maxDrawdown > 8) riskLevel = "Moderate";
        if (volatility > 15 || maxDrawdown > 15) riskLevel = "High";

        setInsights({
          latest,
          change,
          high,
          low,
          volatility,
          sharpe,
          maxDrawdown,
          riskLevel,
          openInterest,
          aum,
          inflow,
        });
      } else setInsights(null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [schemeCode, days]);

  function calculateProjection() {
    if (!insights || dataPoints.length < 2) return;

    const values = dataPoints.map((d) => d.nav);
    const first = values[0];
    const last = values[values.length - 1];
    const yearsAvailable = days / 365;
    const cagr = Math.pow(last / first, 1 / yearsAvailable) - 1;

    const r = cagr || 0.08;
    const totalMonths = years * 12;

    let totalInvested, futureValue;
    if (investmentType === "SIP") {
      totalInvested = amount * totalMonths;
      futureValue = amount * (((Math.pow(1 + r / 12, totalMonths) - 1) / (r / 12)) * (1 + r / 12));
    } else {
      totalInvested = amount;
      futureValue = amount * Math.pow(1 + r, years);
    }

    const gainPercent = ((futureValue - totalInvested) / totalInvested) * 100;

    setProjection({
      totalInvested,
      futureValue,
      gainPercent,
      cagr: r * 100,
    });
  }

  useEffect(() => {
    calculateProjection();
  }, [investmentType, amount, years, insights]);

  const labels = dataPoints.map((d) => d.date);
  const values = dataPoints.map((d) => d.nav);

  const chartData = {
    labels,
    datasets: [
      {
        label: "NAV (₹)",
        data: values,
        borderColor: "#4caf88",
        backgroundColor: "rgba(76, 175, 136, 0.15)",
        borderWidth: 2,
        fill: true,
        pointRadius: 0,
        tension: 0.3, // ✅ smoother line
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#155b52",
        titleColor: "#fff",
        bodyColor: "#fff",
      },
    },
    scales: {
      x: {
        ticks: { color: "#555" },
        grid: { display: false },
      },
      y: {
        ticks: { color: "#555" },
        grid: { color: "#eee" },
      },
    },
  };

  return (
    <div style={{ background: "#f7faf9", minHeight: "100vh" }}>
      {/* NAVBAR */}
      <nav
        style={{
          background: "#4caf88",
          color: "#fff",
          padding: "0.8rem 2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow: "0 4px 8px rgba(0, 0, 0, 0.1)",
        }}
      >
        <h2 style={{ margin: 0, fontWeight: "600" }}>{schemeName}</h2>
        <button
          onClick={() => navigate("/")}
          title="Home"
          style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "#fff",
            padding: "4px 8px",
            transition: "transform 0.2s ease",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
          onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
        >
          <FiHome size={22} />
        </button>
      </nav>

      {/* MAIN CONTENT */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-start",
          gap: "2rem",
          padding: "2rem",
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        {/* LEFT — Chart */}
        <div
          style={{
            flex: "0 0 60%",
            background: "#fff",
            borderRadius: "12px",
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
            padding: "1.5rem",
            height: "600px",
          }}
        >
          <div style={{ marginBottom: "1rem" }}>
            <label>Time Range:&nbsp;</label>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              style={{
                padding: "6px 10px",
                borderRadius: "5px",
                border: "1px solid #ccc",
              }}
            >
              <option value={30}>30 Days</option>
              <option value={60}>60 Days</option>
              <option value={90}>90 Days</option>
              <option value={183}>6 Months</option>
              <option value={365}>1 Year</option>
            </select>
          </div>

          {loading ? (
            <p style={{ textAlign: "center", color: "#999" }}>Loading chart...</p>
          ) : dataPoints.length ? (
            <div style={{ height: "500px" }}>
              <Line data={chartData} options={chartOptions} /> {/* ✅ still a Line chart */}
            </div>
          ) : (
            <p style={{ textAlign: "center", color: "#888", fontStyle: "italic" }}>
              No chart data available.
            </p>
          )}
        </div>

        {/* RIGHT — Insights + Projection */}
        <div
          style={{
            flex: "0 0 38%",
            display: "flex",
            flexDirection: "column",
            gap: "1.5rem",
          }}
        >
          {/* Insights */}
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
              padding: "1.5rem",
            }}
          >
            <h3 style={{ color: "#155b52", marginBottom: "1rem" }}>Analytical Insights</h3>
            {loading ? (
              <p style={{ color: "#999" }}>Fetching data...</p>
            ) : insights ? (
              <>
                <div
                  style={{
                    textAlign: "center",
                    fontWeight: "700",
                    fontSize: "1.6rem",
                    color: "#155b52",
                    marginBottom: "1rem",
                  }}
                >
                  Latest NAV: ₹{insights.latest.toFixed(2)}
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    columnGap: "1rem",
                    rowGap: "0.6rem",
                    lineHeight: "1.8",
                  }}
                >
                  <div>
                    <strong>Change:</strong>{" "}
                    <span style={{ color: insights.change >= 0 ? "green" : "red" }}>
                      {insights.change.toFixed(2)}%
                    </span>
                  </div>
                  <div><strong>Volatility:</strong> {insights.volatility.toFixed(2)}%</div>
                  <div><strong>Sharpe Ratio:</strong> {insights.sharpe.toFixed(2)}</div>
                  <div><strong>Max Drawdown:</strong> {insights.maxDrawdown.toFixed(2)}%</div>
                  <div><strong>Risk Rating:</strong> {insights.riskLevel}</div>
                  <div><strong>Momentum:</strong> {insights.openInterest}</div>
                  <div><strong>AUM:</strong> ₹{insights.aum.toLocaleString()}</div>
                  <div>
                    <strong>Net Inflow/Outflow:</strong>{" "}
                    <span style={{ color: insights.inflow >= 0 ? "green" : "red" }}>
                      {insights.inflow >= 0 ? "+" : "-"}₹
                      {Math.abs(insights.inflow).toLocaleString()}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <p style={{ color: "#777" }}>No analysis available.</p>
            )}
          </div>

          {/* Projection */}
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
              padding: "1.5rem",
            }}
          >
            <h3 style={{ color: "#155b52", marginBottom: "1rem" }}>Return Projection</h3>
            <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
              <button
                onClick={() => setInvestmentType("SIP")}
                style={{
                  padding: "6px 14px",
                  borderRadius: "20px",
                  border:
                    investmentType === "SIP" ? "2px solid #4caf88" : "1px solid #ccc",
                  background:
                    investmentType === "SIP" ? "#e8f5f1" : "white",
                  color: "#155b52",
                  cursor: "pointer",
                }}
              >
                Monthly SIP
              </button>
              <button
                onClick={() => setInvestmentType("Lump")}
                style={{
                  padding: "6px 14px",
                  borderRadius: "20px",
                  border:
                    investmentType === "Lump" ? "2px solid #4caf88" : "1px solid #ccc",
                  background:
                    investmentType === "Lump" ? "#e8f5f1" : "white",
                  color: "#155b52",
                  cursor: "pointer",
                }}
              >
                One-Time
              </button>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label>
                ₹{amount.toLocaleString()} {investmentType === "SIP" ? "per month" : ""}
              </label>
              <input
                type="range"
                min="1000"
                max="100000"
                step="1000"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>

            <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
              {[1, 3, 5, 10].map((y) => (
                <button
                  key={y}
                  onClick={() => setYears(y)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "15px",
                    border: years === y ? "2px solid #4caf88" : "1px solid #ccc",
                    background: years === y ? "#e8f5f1" : "white",
                    color: "#155b52",
                    cursor: "pointer",
                  }}
                >
                  {y} Year{y > 1 ? "s" : ""}
                </button>
              ))}
            </div>

            {projection && (
              <div style={{ marginTop: "1rem", borderTop: "1px solid #ddd", paddingTop: "1rem" }}>
                <p style={{ color: "#444", marginBottom: "0.3rem" }}>
                  Total Investment: <strong>₹{projection.totalInvested.toLocaleString()}</strong>
                </p>
                <p style={{ fontWeight: "bold", color: projection.gainPercent >= 0 ? "green" : "red" }}>
                  Would become ₹{projection.futureValue.toLocaleString()} (
                  {projection.gainPercent >= 0 ? "+" : ""}
                  {projection.gainPercent.toFixed(2)}%)
                </p>
                <p style={{ color: "#555", fontSize: "0.9rem" }}>
                  Based on historical CAGR of {projection.cagr.toFixed(2)}%
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
