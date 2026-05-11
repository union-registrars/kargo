import { describe, expect, test } from 'vitest';

import { RolloutsAnalysisRun, RolloutsJobMetric, RolloutsMetric } from '@ui/gen/api/v2/models';

import { extractFilters } from './extract-analysis-run';

const jobMetric = (...containers: string[]): RolloutsJobMetric =>
  ({
    spec: {
      template: {
        spec: {
          containers: containers.map((name) => ({ name }))
        }
      }
    }
  }) as RolloutsJobMetric;

const analysisRun = (...metrics: RolloutsMetric[]): RolloutsAnalysisRun =>
  ({
    spec: {
      metrics
    }
  }) as RolloutsAnalysisRun;

const metricWithJobProvider = (name: string, ...containers: string[]): RolloutsMetric => ({
  name,
  provider: {
    job: jobMetric(...containers)
  }
});

// Plugin configs arrive as JSON objects, not as the byte strings the
// generated type declares.
const metricWithPluginProvider = (name: string, plugins: Record<string, unknown>): RolloutsMetric =>
  ({
    name,
    provider: {
      plugin: plugins
    }
  }) as RolloutsMetric;

describe('extractFilters', () => {
  test('extracts filters from built-in JobMetric providers', () => {
    const filters = extractFilters(analysisRun(metricWithJobProvider('smoke-test', 'smoke')));

    expect(filters).toEqual({
      jobNames: ['smoke-test'],
      containerNames: {
        'smoke-test': ['smoke']
      }
    });
  });

  test('extracts filters from JobMetric-shaped plugin providers', () => {
    const filters = extractFilters(
      analysisRun(
        metricWithPluginProvider('e2e-tests', {
          'example/job-plugin': { job: jobMetric('e2e') }
        })
      )
    );

    expect(filters).toEqual({
      jobNames: ['e2e-tests'],
      containerNames: {
        'e2e-tests': ['e2e']
      }
    });
  });

  test('ignores plugin providers without a job config', () => {
    const filters = extractFilters(
      analysisRun(
        metricWithPluginProvider('web-check', {
          'example/web-plugin': { url: 'https://example.com' }
        })
      )
    );

    expect(filters).toEqual({
      jobNames: [],
      containerNames: {}
    });
  });

  test('extracts filters from built-in and plugin JobMetric providers together', () => {
    const filters = extractFilters(
      analysisRun(
        metricWithJobProvider('smoke-test', 'smoke'),
        metricWithPluginProvider('e2e-tests', {
          'example/job-plugin': { job: jobMetric('e2e', 'sidecar') }
        })
      )
    );

    expect(filters).toEqual({
      jobNames: ['smoke-test', 'e2e-tests'],
      containerNames: {
        'smoke-test': ['smoke'],
        'e2e-tests': ['e2e', 'sidecar']
      }
    });
  });
});
