import { crypto } from "jsr:@std/crypto";

// Map to store requests per second: bucket (seconds since epoch) -> request count
const requestsPerSecond = new Map<number, number>();

// Helper to get current bucket (seconds)
function getCurrentBucket(): number {
  return Math.floor(Date.now() / 1000);
}

// Function to increment current bucket count
function recordRequest() {
  const bucket = getCurrentBucket();
  const count = requestsPerSecond.get(bucket) || 0;
  requestsPerSecond.set(bucket, count + 1);

  // Optional: Cleanup old buckets (older than 10 minutes)
  const tenMinutesAgo = bucket - 600;
  for (const key of requestsPerSecond.keys()) {
    if (key < tenMinutesAgo) {
      requestsPerSecond.delete(key);
    }
  }
}

// Function to get data for chart (sorted by bucket)
function getChartData() {
  const now = getCurrentBucket();
  const data = [];
  // Show last 60 seconds (even if no requests)
  for (let i = 59; i >= 0; i--) {
    const bucket = now - i;
    data.push({
      time: new Date(bucket * 1000).toLocaleTimeString(),
      requests: requestsPerSecond.get(bucket) || 0,
    });
  }
  return data;
}

const handler = async (req: Request): Promise<Response> => {
  const url = new URL(req.url);

  if (url.pathname === "/chart") {
    const data = getChartData();
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Requests Per Second</title>
          <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
          <style>
            body { font-family: sans-serif; padding: 20px; }
            .container { width: 80%; margin: auto; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Requests Per Second (Last 60s)</h1>
            <canvas id="myChart"></canvas>
          </div>
          <script>
            const ctx = document.getElementById('myChart').getContext('2d');
            const data = ${JSON.stringify(data)};
            new Chart(ctx, {
              type: 'line',
              data: {
                labels: data.map(d => d.time),
                datasets: [{
                  label: '# of Requests',
                  data: data.map(d => d.requests),
                  borderColor: 'rgb(75, 192, 192)',
                  tension: 0.1,
                  fill: false
                }]
              },
              options: {
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      stepSize: 1
                    }
                  }
                },
                animation: false
              }
            });
            // Auto-refresh every second
            setTimeout(() => window.location.reload(), 1000);
          </script>
        </body>
      </html>
    `;
    return new Response(html, {
      headers: { "content-type": "text/html" },
    });
  }

  // Default endpoint: Generate UUID and return "Hello <UUID>"
  recordRequest();
  const uuid = crypto.randomUUID();
  return new Response(`Hello ${uuid}\n`);
};

console.log("Server running on http://localhost:8000");
Deno.serve({ port: 8000 }, handler);
