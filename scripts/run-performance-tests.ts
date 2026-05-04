#!/usr/bin/env tsx

import { performance } from "node:perf_hooks";
import { readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import process from "node:process";

import { buildExplorer } from "../src/core";
import { knnGraph } from "../src/knn-graph";

type BenchmarkCase = {
  name: string;
  size: number;
  dimensions: number;
  iterations: number;
};

type BenchmarkResult = {
  name: string;
  outcome: "passed" | "failed";
  duration: number;
  averageDuration: number;
  minDuration: number;
  maxDuration: number;
  iterations: number;
  dataset: {
    size: number;
    dimensions: number;
  };
};

type PerformanceResults = {
  timestamp: string;
  runtime: "typescript";
  platform: string;
  nodeVersion: string;
  cpu: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  duration: number;
  tests: BenchmarkResult[];
};

type CliOptions = {
  baseline?: string;
  output: string;
  report?: string;
  threshold: number;
  verbose: boolean;
};

const BENCHMARK_CASES: BenchmarkCase[] = [
  { name: "knn_graph_small", size: 250, dimensions: 64, iterations: 8 },
  { name: "knn_graph_medium", size: 1_000, dimensions: 128, iterations: 5 },
  { name: "build_explorer_small", size: 250, dimensions: 64, iterations: 6 },
  { name: "build_explorer_medium", size: 750, dimensions: 128, iterations: 4 },
];

const DEFAULT_OUTPUT_FILE = () =>
  `performance_results_${new Date().toISOString().replaceAll(":", "-")}.json`;

const parseArgs = (argv: string[]): CliOptions => {
  const options: CliOptions = {
    output: DEFAULT_OUTPUT_FILE(),
    threshold: 1.5,
    verbose: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const next = argv[index + 1];

    if ((argument === "--output" || argument === "-o") && next) {
      options.output = next;
      index += 1;
      continue;
    }

    if ((argument === "--report" || argument === "-r") && next) {
      options.report = next;
      index += 1;
      continue;
    }

    if ((argument === "--baseline" || argument === "-b") && next) {
      options.baseline = next;
      index += 1;
      continue;
    }

    if ((argument === "--threshold" || argument === "-t") && next) {
      const threshold = Number(next);
      if (!Number.isNaN(threshold) && threshold > 0) {
        options.threshold = threshold;
      }
      index += 1;
      continue;
    }

    if (argument === "--verbose" || argument === "-v") {
      options.verbose = true;
    }
  }

  return options;
};

const createRandom = (seed: number) => {
  let current = seed >>> 0;

  return () => {
    current = (1664525 * current + 1013904223) >>> 0;
    return current / 2 ** 32;
  };
};

const createRecords = (input: { size: number; dimensions: number }) => {
  const random = createRandom(input.size * 1009 + input.dimensions * 9173);

  return Array.from({ length: input.size }, (_, index) => ({
    id: `record-${index}`,
    label: `Record ${index}`,
    embedding: Array.from(
      { length: input.dimensions },
      () => random() * 2 - 1,
    ),
  }));
};

const summarizeDurations = (durations: number[]) => {
  const total = durations.reduce((sum, value) => sum + value, 0);
  const average = total / durations.length;
  const min = Math.min(...durations);
  const max = Math.max(...durations);

  return {
    duration: total,
    averageDuration: average,
    minDuration: min,
    maxDuration: max,
  };
};

const runBenchmarkCase = (benchmarkCase: BenchmarkCase) => {
  const records = createRecords({
    size: benchmarkCase.size,
    dimensions: benchmarkCase.dimensions,
  });
  const durations =
    benchmarkCase.name.startsWith("knn_graph")
      ? Array.from({ length: benchmarkCase.iterations }, () => {
          const start = performance.now();
          knnGraph(
            records.map((record) => record.embedding),
            {},
          );
          return performance.now() - start;
        })
      : Array.from({ length: benchmarkCase.iterations }, () => {
          const start = performance.now();
          buildExplorer(records, {});
          return performance.now() - start;
        });
  const summary = summarizeDurations(durations);

  return {
    name: benchmarkCase.name,
    outcome: "passed",
    iterations: benchmarkCase.iterations,
    dataset: {
      size: benchmarkCase.size,
      dimensions: benchmarkCase.dimensions,
    },
    ...summary,
  } satisfies BenchmarkResult;
};

const runPerformanceTests = (verbose: boolean) => {
  console.log("Running evoc TypeScript performance benchmarks...");
  console.log(`Platform: ${os.platform()} ${os.release()}`);
  console.log(`Node: ${process.version}`);
  console.log("-".repeat(60));

  const start = performance.now();
  const tests = BENCHMARK_CASES.map((benchmarkCase) => {
    const result = runBenchmarkCase(benchmarkCase);

    if (verbose) {
      console.log(
        `${result.name}: avg ${result.averageDuration.toFixed(2)}ms ` +
          `(min ${result.minDuration.toFixed(2)}ms, max ${result.maxDuration.toFixed(2)}ms)`,
      );
    }

    return result;
  });
  const duration = performance.now() - start;

  console.log(`\nAll performance benchmarks passed in ${(duration / 1000).toFixed(1)} seconds`);

  return {
    timestamp: new Date().toISOString(),
    runtime: "typescript",
    platform: `${os.platform()} ${os.release()}`,
    nodeVersion: process.version,
    cpu: os.cpus()[0]?.model ?? "unknown",
    totalTests: tests.length,
    passedTests: tests.length,
    failedTests: 0,
    duration,
    tests,
  } satisfies PerformanceResults;
};

const writeJson = async (path: string, data: PerformanceResults) => {
  await writeFile(path, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  console.log(`Performance results written to ${path}`);
};

const writeReport = async (path: string, data: PerformanceResults) => {
  const lines = [
    "# evoc performance report",
    "",
    `- Timestamp: ${data.timestamp}`,
    `- Runtime: ${data.runtime}`,
    `- Platform: ${data.platform}`,
    `- Node: ${data.nodeVersion}`,
    `- CPU: ${data.cpu}`,
    `- Total benchmarks: ${data.totalTests}`,
    `- Total duration: ${(data.duration / 1000).toFixed(2)}s`,
    "",
    "## Benchmarks",
    "",
    ...data.tests.map(
      (test) =>
        `- ${test.name}: avg ${test.averageDuration.toFixed(2)}ms, ` +
        `min ${test.minDuration.toFixed(2)}ms, max ${test.maxDuration.toFixed(2)}ms ` +
        `(${test.iterations} iterations, n=${test.dataset.size}, d=${test.dataset.dimensions})`,
    ),
    "",
  ];

  await writeFile(path, lines.join("\n"), "utf8");
  console.log(`Performance report written to ${path}`);
};

const parseBaselineTests = (data: unknown) => {
  if (typeof data !== "object" || data === null || !("tests" in data)) {
    return [];
  }

  const tests = data.tests;
  if (!Array.isArray(tests)) {
    return [];
  }

  return tests.flatMap((test) => {
    if (typeof test !== "object" || test === null) {
      return [];
    }

    const { name, duration, averageDuration } = test as {
      name?: unknown;
      duration?: unknown;
      averageDuration?: unknown;
    };

    if (typeof name !== "string") {
      return [];
    }

    const baselineDuration =
      typeof averageDuration === "number"
        ? averageDuration
        : typeof duration === "number"
          ? duration
          : null;

    if (baselineDuration === null) {
      return [];
    }

    return [{ name, duration: baselineDuration }];
  });
};

const checkPerformanceRegression = async (
  current: PerformanceResults,
  baselinePath: string,
  threshold: number,
) => {
  const baseline = JSON.parse(
    await readFile(baselinePath, "utf8"),
  ) as unknown;
  const baselineTests = new Map(
    parseBaselineTests(baseline).map((test) => [test.name, test.duration]),
  );
  const regressions = current.tests.flatMap((test) => {
    const baselineDuration = baselineTests.get(test.name);
    if (baselineDuration === undefined || baselineDuration <= 0) {
      return [];
    }

    const ratio = test.averageDuration / baselineDuration;
    if (ratio <= threshold) {
      return [];
    }

    return [{ name: test.name, ratio, baselineDuration, currentDuration: test.averageDuration }];
  });

  if (regressions.length === 0) {
    console.log("\nNo significant performance regressions detected");
    return true;
  }

  console.log("\nPerformance regressions detected:");
  regressions.forEach((regression) => {
    console.log(
      `- ${regression.name}: ${regression.ratio.toFixed(2)}x slower ` +
        `(${regression.currentDuration.toFixed(2)}ms vs ${regression.baselineDuration.toFixed(2)}ms)`,
    );
  });

  return false;
};

const main = async () => {
  const options = parseArgs(process.argv.slice(2));
  const results = runPerformanceTests(options.verbose);

  await writeJson(options.output, results);

  if (options.report) {
    await writeReport(options.report, results);
  }

  if (!options.baseline) {
    return 0;
  }

  return (await checkPerformanceRegression(
    results,
    options.baseline,
    options.threshold,
  ))
    ? 0
    : 1;
};

void main().then((code) => {
  process.exitCode = code;
});
