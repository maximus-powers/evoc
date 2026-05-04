import { createRandom } from "./random";

export const labelPropagationInit = (
  embeddings: number[][],
  adjacency: Array<Array<{ index: number; weight: number }>>,
  dimensions: number,
  seed: number,
) => {
  const random = createRandom(seed);
  const basis = embeddings[0]?.map(() =>
    Array.from({ length: dimensions }, () => random() * 2 - 1),
  );

  const initial = embeddings.map((embedding) =>
    Array.from({ length: dimensions }, (_, dimension) =>
      embedding.reduce(
        (sum, value, index) => sum + value * (basis?.[index]?.[dimension] ?? 0),
        0,
      ),
    ),
  );

  let current = initial;

  adjacency.forEach(() => {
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
  });

  return current;
};
