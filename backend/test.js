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
 * API: /api/testnav?code=119551&days=30
 */
app.get("/api/testnav", async (req, res) => {
  const code = req.query.code || "119551";
  const days = parseInt(req.query.days) || 30;

  try {
    const allNavs = await fetchSchemeHistory(code);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const filtered = allNavs.filter((x) => new Date(x.date) >= cutoff);

    const file = path.join(DATA_DIR, `scheme_${code}.json`);
    fs.writeFileSync(file, JSON.stringify(filtered, null, 2), "utf-8");

    res.json({ schemeCode: code, rangeDays: days, navs: filtered });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Chart page for quick debugging
 */
app.get("/chart", (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Chart Debug</title>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
      </head>
      <body>
        <h2>NAV Chart Debug</h2>
        <canvas id="chart" width="800" height="400"></canvas>
        <script>
          fetch("/api/testnav?code=119551&days=30")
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
                    borderColor: 'blue',
                    fill: true
                  }]
                }
              });
            });
        </script>
      </body>
    </html>
  `);
});

app.listen(PORT, () =>
  console.log(`🚀 Backend running at http://localhost:${PORT}`)
);
