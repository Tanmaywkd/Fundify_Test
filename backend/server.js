const express = require("express");
const https = require("https");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
const PORT = 5050;

const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

/**
 * Fetch NAV data from MFAPI.in
 */
function fetchSchemeHistory(code) {
  return new Promise((resolve, reject) => {
    const url = `https://api.mfapi.in/mf/${code}`;
    https
      .get(url, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(data);
            if (!parsed.data) return reject(new Error("Invalid MFAPI response"));
            const navs = parsed.data.map((d) => ({
              date: d.date,
              nav: parseFloat(d.nav),
            }));
            resolve(navs.reverse()); // oldest → newest
          } catch (err) {
            reject(err);
          }
        });
      })
      .on("error", reject);
  });
}

/**
 * Convert DD-MM-YYYY → Date
 */
function parseIndianDate(dateStr) {
  const [dd, mm, yyyy] = dateStr.split("-");
  return new Date(`${yyyy}-${mm}-${dd}`);
}

/**
 * API: /api/testnav?code=119551&days=90
 * Filter by actual calendar date range (not NAV count)
 */
app.get("/api/testnav", async (req, res) => {
  const code = req.query.code || "119551";
  const days = parseInt(req.query.days) || 30;

  try {
    const allNavs = await fetchSchemeHistory(code);

    // Compute true cutoff date (India local time)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cutoff = new Date(today);
    cutoff.setDate(today.getDate() - days);

    // Helper to parse DD-MM-YYYY safely
    const parseIndianDate = (str) => {
      const [dd, mm, yyyy] = str.split("-");
      return new Date(`${yyyy}-${mm}-${dd}T00:00:00+05:30`);
    };

    // Filter by calendar range
    const filtered = allNavs.filter((entry) => {
      const d = parseIndianDate(entry.date);
      return d >= cutoff && d <= today;
    });

    // Sort oldest → newest
    filtered.sort((a, b) => parseIndianDate(a.date) - parseIndianDate(b.date));

    const file = path.join(DATA_DIR, `scheme_${code}.json`);
    fs.writeFileSync(file, JSON.stringify(filtered, null, 2), "utf-8");

    res.json({
      schemeCode: code,
      rangeDays: days,
      rangeFrom: cutoff.toISOString().split("T")[0],
      rangeTo: today.toISOString().split("T")[0],
      returnedRecords: filtered.length,
      navs: filtered,
    });
  } catch (err) {
    console.error("❌ Error fetching:", err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Quick chart route for debugging
 */
app.get("/chart", (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Chart Debug</title>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
      </head>
      <body style="font-family: Arial, sans-serif;">
        <h2>NAV Chart Debug</h2>
        <canvas id="chart" width="900" height="450"></canvas>
        <script>
          fetch("/api/testnav?code=119551&days=90")
            .then(r => r.json())
            .then(data => {
              const ctx = document.getElementById('chart').getContext('2d');
              new Chart(ctx, {
                type: 'line',
                data: {
                  labels: data.navs.map(d => d.date),
                  datasets: [{
                    label: 'NAV (₹)',
                    data: data.navs.map(d => d.nav),
                    borderColor: 'green',
                    fill: true,
                    tension: 0.3
                  }]
                },
                options: {
                  scales: {
                    x: { title: { display: true, text: 'Date' } },
                    y: { title: { display: true, text: 'NAV (₹)' } }
                  }
                }
              });
            });
        </script>
      </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`🚀 Backend running at http://localhost:${PORT}`);
  console.log(`Try: http://localhost:${PORT}/api/testnav?code=119551&days=180`);
});
