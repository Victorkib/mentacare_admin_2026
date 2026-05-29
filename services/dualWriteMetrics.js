const counters = {
  upsertSuccess: 0,
  upsertFailure: 0,
  deleteSuccess: 0,
  deleteFailure: 0,
  skipped: 0,
};

export const markDualWriteMetric = (metric) => {
  if (!(metric in counters)) return;
  counters[metric] += 1;
};

export const getDualWriteMetrics = () => ({ ...counters });
