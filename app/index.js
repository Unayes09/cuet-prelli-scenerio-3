const express = require('express');
const client = require('prom-client');
const app = express();

const PORT = 5000;
const METRICS_PORT = 8000;

// --- 1. Prometheus Metrics Definitions ---

// Register all metrics to the default registry
const register = client.register;

// Custom Metric 1: HTTP Request Duration (Summary)
const httpRequestDurationSeconds = new client.Summary({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'code'],
  percentiles: [0.5, 0.9, 0.99]
});

// Custom Metric 2: Application Up Status (Gauge)
// Used for the application availability alert
const appUpStatus = new client.Gauge({
    name: 'app_up_status',
    help: '1 if the application is healthy, 0 otherwise'
});

// Custom Metric 3: Health Check Failure Counter
const healthCheckFailuresTotal = new client.Counter({
    name: 'health_check_failures_total',
    help: 'Total number of simulated health check failures'
});

// Initialize UP status to 1 (Healthy)
let isHealthy = true;
appUpStatus.set(1);

// --- 2. Middleware and Routes ---

// Middleware to track request duration
app.use((req, res, next) => {
  const end = httpRequestDurationSeconds.startTimer();
  res.on('finish', () => {
    end({ method: req.method, route: req.url, code: res.statusCode });
  });
  next();
});

// Main Route (simulates variable response time)
app.get('/', (req, res) => {
  // Simulate variable load/response time (10ms to 500ms)
  const sleepDuration = Math.random() * 490 + 10;
  setTimeout(() => {
    res.status(200).send('Hello from the monitored Node.js service!');
  }, sleepDuration);
});

// Expose Metrics Endpoint for Prometheus to scrape
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  // Collect default metrics (CPU, Memory, GC, etc.) and custom metrics
  res.end(await register.metrics());
});

// Route to manually set the app to unhealthy
app.get('/unhealthy', (req, res) => {
    isHealthy = false;
    appUpStatus.set(0);
    healthCheckFailuresTotal.inc();
    res.status(500).send('App is now set to unhealthy (app_up_status=0).');
});

// Route to manually set the app back to healthy
app.get('/healthy', (req, res) => {
    isHealthy = true;
    appUpStatus.set(1);
    res.status(200).send('App is now set to healthy (app_up_status=1).');
});


// Start the main Express server
app.listen(PORT, () => {
  console.log(`Demo App running on port ${PORT}`);
});

// Start a separate Express server just for metrics on port 8000
const metricsApp = express();
metricsApp.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    // Collect all standard and custom metrics
    res.end(await register.metrics());
});

metricsApp.listen(METRICS_PORT, () => {
    console.log(`Metrics server listening on port ${METRICS_PORT}`);
});