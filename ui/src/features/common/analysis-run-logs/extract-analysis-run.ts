import { RolloutsAnalysisRun, RolloutsJobMetric, RolloutsMetric } from '@ui/gen/api/v2/models';

// The OpenAPI spec types plugin configs as byte strings, but the API server
// serializes them as the raw JSON objects stored in the AnalysisRun.
const getJobMetric = (metric: RolloutsMetric): RolloutsJobMetric | undefined => {
  if (metric?.provider?.job) {
    return metric.provider.job;
  }

  for (const pluginConfig of Object.values(metric?.provider?.plugin || {}) as unknown[]) {
    const job = (pluginConfig as { job?: RolloutsJobMetric } | null)?.job;
    if (job) {
      return job;
    }
  }
};

export const extractFilters = (ar?: RolloutsAnalysisRun) => {
  const jobMetrics =
    ar?.spec?.metrics
      ?.map((metric) => ({ name: metric?.name, job: getJobMetric(metric) }))
      .filter(
        (metric): metric is { name: string; job: RolloutsJobMetric } =>
          !!metric.name && !!metric.job
      ) || [];

  const containerNames: Record<string, string[]> = {};

  for (const { name, job } of jobMetrics) {
    const containers = job?.spec?.template?.spec?.containers;

    for (const container of containers || []) {
      if (!containerNames[name]) {
        containerNames[name] = [];
      }

      if (container?.name) {
        containerNames[name].push(container.name);
      }
    }
  }

  return {
    jobNames: jobMetrics.map(({ name }) => name),
    containerNames
  };
};
