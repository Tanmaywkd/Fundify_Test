import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FiHome } from "react-icons/fi";

const BACKEND_URL = "http://localhost:5050";

export default function FundList() {
    const navigate = useNavigate();
    const [selectedScheme, setSelectedScheme] = useState(null);
    const [insights, setInsights] = useState(null);
    const [loading, setLoading] = useState(false);

    // 6 sample schemes from 6 different AMCs
    const schemes = [
        {
            schemeName: "Aditya Birla Sun Life Banking & PSU Debt Fund - DIRECT - IDCW",
            schemeCode: 119551,
            amc: "Aditya Birla Sun Life Mutual Fund",
        },
        {
            schemeName: "Axis Banking & PSU Debt Fund - Direct Plan - Growth Option",
            schemeCode: 120438,
            amc: "Axis Mutual Fund",
        },
        {
            schemeName: "ICICI Prudential FMCG Fund - Direct Plan - Growth",
            schemeCode: 120587,
            amc: "ICICI Prudential Mutual Fund",
        },
        {
            schemeName: "Nippon India Small Cap Fund - Direct Plan - Growth Option",
            schemeCode: 118778,
            amc: "Nippon India Mutual Fund",
        },
        {
            schemeName: "SBI Magnum Ultra Short Duration Fund - Direct Plan - Growth",
            schemeCode: 119828,
            amc: "SBI Mutual Fund",
        },
        {
            schemeName: "Kotak Large Cap Fund - Growth - Direct",
            schemeCode: 120152,
            amc: "Kotak Mahindra Mutual Fund",
        },
    ];

    // Fetch NAV data + generate insights
    async function fetchInsights(scheme) {
        setLoading(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/testnav?code=${scheme.schemeCode}&days=60`);
            const json = await res.json();
            const navs = json.navs || [];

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

                setInsights({
                    latest,
                    change,
                    high,
                    low,
                    volatility,
                });
            } else {
                setInsights(null);
            }
        } catch (err) {
            console.error(err);
            setInsights(null);
        } finally {
            setLoading(false);
        }
    }

    const handleSelectScheme = (scheme) => {
        setSelectedScheme(scheme);
        fetchInsights(scheme);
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
                <h2 style={{ margin: 0, fontWeight: "600" }}>Fundify Dashboard</h2>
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
                    boxSizing: "border-box",
                }}
            >
                {/* LEFT COLUMN — Fund List */}
                <div
                    style={{
                        flex: "0 0 60%",
                        background: "#fff",
                        borderRadius: "12px",
                        boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                        padding: "1.5rem",
                    }}
                >
                    <h2 style={{ color: "#155b52", marginBottom: "0.5rem" }}>Mutual Fund Schemes</h2>
                    <p style={{ color: "#555", marginBottom: "1.5rem" }}>
                        Click on a scheme to view analysis and chart insights.
                    </p>

                    <table
                        style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            borderRadius: "10px",
                            overflow: "hidden",
                        }}
                    >
                        <thead style={{ background: "#4caf88", color: "#fff" }}>
                            <tr>
                                <th style={{ textAlign: "left", padding: "12px" }}>#</th>
                                <th style={{ textAlign: "left", padding: "12px" }}>Scheme Name</th>
                                <th style={{ textAlign: "left", padding: "12px" }}>AMC</th>
                                <th style={{ textAlign: "center", padding: "12px" }}>Code</th>
                            </tr>
                        </thead>
                        <tbody>
                            {schemes.map((scheme, index) => (
                                <tr
                                    key={scheme.schemeCode}
                                    onClick={() => handleSelectScheme(scheme)}
                                    style={{
                                        cursor: "pointer",
                                        background:
                                            selectedScheme?.schemeCode === scheme.schemeCode ? "#e8f5f1" : "#fff",
                                        transition: "background 0.2s",
                                    }}
                                    onMouseEnter={(e) => (e.currentTarget.style.background = "#e8f5f1")}
                                    onMouseLeave={(e) =>
                                    (e.currentTarget.style.background =
                                        selectedScheme?.schemeCode === scheme.schemeCode ? "#e8f5f1" : "#fff")
                                    }
                                >
                                    <td style={{ padding: "12px", color: "#555" }}>{index + 1}</td>
                                    <td style={{ padding: "12px", color: "#155b52", fontWeight: "bold" }}>
                                        {scheme.schemeName}
                                    </td>
                                    <td style={{ padding: "12px", color: "#444" }}>{scheme.amc}</td>
                                    <td
                                        style={{
                                            padding: "12px",
                                            textAlign: "center",
                                            color: "#666",
                                            fontFamily: "monospace",
                                        }}
                                    >
                                        {scheme.schemeCode}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* RIGHT COLUMN — Insights + Chart Preview */}
                <div
                    style={{
                        flex: "0 0 38%",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1.5rem",
                    }}
                >
                    {/* INSIGHTS */}
                    <div
                        style={{
                            background: "#fff",
                            borderRadius: "12px",
                            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
                            padding: "1.5rem",
                            minHeight: "220px",
                        }}
                    >
                        <h3 style={{ color: "#155b52", marginBottom: "0.5rem" }}>
                            {selectedScheme ? selectedScheme.schemeName : "Select a Scheme"}
                        </h3>
                        {selectedScheme && (
                            <p style={{ color: "#555", marginBottom: "1rem" }}>
                                AMC: {selectedScheme.amc}
                            </p>
                        )}

                        {loading ? (
                            <p style={{ color: "#999" }}>Fetching data...</p>
                        ) : insights ? (
                            <ul style={{ listStyle: "none", padding: 0, margin: 0, lineHeight: "1.8" }}>
                                <li>
                                    <strong>Latest NAV:</strong> ₹{insights.latest.toFixed(2)}
                                </li>
                                <li>
                                    <strong>Change (30 days):</strong>{" "}
                                    <span style={{ color: insights.change >= 0 ? "green" : "red" }}>
                                        {insights.change.toFixed(2)}%
                                    </span>
                                </li>
                                <li><strong>High (60 days):</strong> ₹{insights.high.toFixed(2)}</li>
                                <li><strong>Low (60 days):</strong> ₹{insights.low.toFixed(2)}</li>
                                <li>
                                    <strong>Volatility:</strong> {insights.volatility.toFixed(2)}%
                                </li>
                            </ul>
                        ) : (
                            <p style={{ color: "#777" }}>No analysis available yet.</p>
                        )}
                    </div>

                    {/* CHART PREVIEW / BUTTON */}
                    <div
                        style={{
                            flex: 1,
                            background: "#fff",
                            borderRadius: "12px",
                            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
                            padding: "1.5rem",
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            color: "#888",
                            fontStyle: "italic",
                        }}
                    >
                        {selectedScheme ? (
                            <button
                                onClick={() =>
                                    navigate(`/chart/${selectedScheme.schemeCode}`, {
                                        state: selectedScheme,
                                    })
                                }
                                style={{
                                    padding: "10px 20px",
                                    background: "#4caf88",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "500",
                                    transition: "all 0.2s ease",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = "#3e9675")}
                                onMouseLeave={(e) => (e.currentTarget.style.background = "#4caf88")}
                            >
                                View Full Chart →
                            </button>
                        ) : (
                            "Select a scheme to view chart"
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
