import { labelPropagationInit } from "./label-propagation";

export const nodeEmbedding = (
  embeddings: number[][],
  adjacency: Array<Array<{ index: number; weight: number }>>,
  dimensions: number,
  passes: number,
  seed: number,
) => {
  const initial = labelPropagationInit(embeddings, adjacency, dimensions, seed);
  let current = initial;

  for (let pass = 0; pass < passes; pass += 1) {
    current = current.map((vector, source) => {
      const neighbors = adjacency[source];
      if (!neighbors || neighbors.length === 0) {
        return vector;
      }

      const totals = vector.map((value) => value);
      let weightSum = 1;

      neighbors.forEach((neighbor) => {
        const neighborVector = current[neighbor.index];
        if (!neighborVector) {
          return;
        }

        weightSum += neighbor.weight;
        neighborVector.forEach((value, index) => {
          totals[index] = (totals[index] ?? 0) + value * neighbor.weight;
        });
      });

      return totals.map((value) => value / weightSum);
    });
  }

  return current;
};
