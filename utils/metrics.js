const counters = {
  requestsTotal: 0,
  tasksAccepted: 0,
  tasksCompleted: 0,
  tasksQueued: 0,
  tasksDelayed: 0,
  tasksRetried: 0,
  tasksDeadLettered: 0,
  taskFailures: 0,
  requestErrors: 0,
};

export const incrementMetric = (name, value = 1) => {
  counters[name] = (counters[name] ?? 0) + value;
};

export const getMetricsSnapshot = () => ({
  ...counters,
  uptimeSeconds: Math.floor(process.uptime()),
  timestamp: new Date().toISOString(),
});
