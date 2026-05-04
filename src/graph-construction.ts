import type { KnnGraph } from "./knn-graph";

export type WeightedNeighbor = {
  index: number;
  weight: number;
};

export const neighborGraphMatrix = (graph: KnnGraph) => {
  const adjacency = graph.neighbors.map(() => [] as WeightedNeighbor[]);

  graph.neighbors.forEach((targets, source) => {
    targets.forEach((target, offset) => {
      const weight = graph.similarities[source]?.[offset] ?? 0;
      adjacency[source]!.push({ index: target, weight });
      adjacency[target]!.push({ index: source, weight });
    });
  });

  return adjacency.map((neighbors) => {
    const seen = new Map<number, number>();
    neighbors.forEach((neighbor) => {
      const current = seen.get(neighbor.index) ?? -Infinity;
      if (neighbor.weight > current) {
        seen.set(neighbor.index, neighbor.weight);
      }
    });

    return [...seen.entries()]
      .map(([index, weight]) => ({ index, weight }))
      .sort((left, right) => right.weight - left.weight);
  });
};
