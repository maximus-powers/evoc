import { clamp, cosineSimilarity, normalize } from "./math";
import type { ExplorerOptions } from "./types";

export type KnnGraph = {
  normalized: number[][];
  neighbors: number[][];
  similarities: number[][];
};

const sortNeighbors = (scores: Array<{ index: number; similarity: number }>) =>
  scores.sort((left, right) => right.similarity - left.similarity);

export const knnGraph = (
  embeddings: number[][],
  options: ExplorerOptions,
): KnnGraph => {
  const normalized = embeddings.map(normalize);
  const neighborCount = clamp(
    options.neighborCount ?? 15,
    2,
    Math.max(2, normalized.length - 1),
  );

  const neighbors = normalized.map((vector, source) => {
    const scores = normalized
      .map((candidate, target) => {
        if (source === target) {
          return null;
        }

        return {
          index: target,
          similarity: cosineSimilarity(vector, candidate),
        };
      })
      .filter((value): value is { index: number; similarity: number } => value !== null);

    return sortNeighbors(scores)
      .slice(0, neighborCount)
      .map((entry) => entry.index);
  });

  const similarities = normalized.map((vector, source) =>
    neighbors[source]!.map((target) => cosineSimilarity(vector, normalized[target]!)),
  );

  return {
    normalized,
    neighbors,
    similarities,
  };
};
