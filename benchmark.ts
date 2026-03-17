import autocannon from "npm:autocannon";

const url = "http://localhost:8000";

console.log(`Starting benchmark against ${url}...`);

const instance = autocannon({
  url,
  connections: 10, // default
  pipelining: 1, // default
  duration: 10 // default
}, (err: any, result: any) => {
  if (err) {
    console.error("Benchmark failed:", err);
  } else {
    console.log("Benchmark complete!");
    console.log(`Requests: ${result.requests.total}`);
    console.log(`Duration: ${result.duration}s`);
    console.log(`Average RPS: ${result.requests.average}`);
    console.log(`Average Latency: ${result.latency.average} ms`);
  }
});

// Capture and print stats as they come
autocannon.track(instance, { render: true });
