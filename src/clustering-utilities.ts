import { averageVectors, clamp, cosineSimilarity } from "./math";
import type { ExplorerDuplicate } from "./types";

const unique = <T>(values: T[]) => [...new Set(values)];

export const buildLayerCounts = (
  size: number,
  maxLayers: number,
  minClusterSize: number,
) => {
  if (size <= 1) {
    return [1];
  }

  const upperBound = Math.max(2, Math.floor(size / Math.max(minClusterSize, 1)));
  const layers = unique(
    Array.from({ length: maxLayers }, (_, index) =>
      Math.max(1, Math.round(upperBound / 2 ** index)),
    ),
  );

  return layers.sort((left, right) => right - left);
};

export const buildClusters = (labels: number[]) => {
  const grouped = new Map<number, number[]>();

  labels.forEach((clusterId, recordIndex) => {
    const records = grouped.get(clusterId) ?? [];
    records.push(recordIndex);
    grouped.set(clusterId, records);
  });

  return [...grouped.entries()].map(([clusterId, recordIndexes]) => ({
    clusterId,
    recordIndexes,
  }));
};

export const labelVector = (
  size: number,
  components: number[][],
): number[] => {
  const labels = Array.from({ length: size }, (_, index) => index);

  components.forEach((component, clusterId) => {
    component.forEach((recordIndex) => {
      labels[recordIndex] = clusterId;
    });
  });

  return labels;
};

export const membershipStrengths = (
  embeddings: number[][],
  labels: number[],
) => {
  const clusters = buildClusters(labels);
  const centroids = new Map(
    clusters.map((cluster) => [
      cluster.clusterId,
      averageVectors(cluster.recordIndexes.map((index) => embeddings[index]!)),
    ]),
  );

  return labels.map((clusterId, index) =>
    clamp(cosineSimilarity(embeddings[index]!, centroids.get(clusterId) ?? []), 0, 1),
  );
};

export const findDuplicates = (
  recordIds: string[],
  embeddings: number[][],
  threshold: number,
) => {
  const duplicates: ExplorerDuplicate[] = [];

  embeddings.forEach((left, leftIndex) => {
    embeddings.slice(leftIndex + 1).forEach((right, offset) => {
      const rightIndex = leftIndex + offset + 1;
      const similarity = cosineSimilarity(left, right);

      if (similarity >= threshold) {
        duplicates.push({
          leftId: recordIds[leftIndex]!,
          rightId: recordIds[rightIndex]!,
          similarity,
        });
      }
    });
  });

  return duplicates.sort((left, right) => right.similarity - left.similarity);
};
