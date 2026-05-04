import { parallelBoruvka } from "./boruvka";
import { buildClusterTree } from "./cluster-trees";
import {
  buildLayerCounts,
  findDuplicates,
  labelVector,
  membershipStrengths,
} from "./clustering-utilities";
import { neighborGraphMatrix } from "./graph-construction";
import { knnGraph } from "./knn-graph";
import { nodeEmbedding } from "./node-embedding";
import type { ExplorerOptions, LayeredClusters } from "./types";

const connectedComponents = (size: number, edges: Array<{ left: number; right: number }>) => {
  const adjacency = Array.from({ length: size }, () => [] as number[]);

  edges.forEach((edge) => {
    adjacency[edge.left]!.push(edge.right);
    adjacency[edge.right]!.push(edge.left);
  });

  const visited = new Set<number>();
  const components: number[][] = [];

  adjacency.forEach((_, start) => {
    if (visited.has(start)) {
      return;
    }

    const stack = [start];
    const component: number[] = [];

    while (stack.length > 0) {
      const index = stack.pop();
      if (index === undefined || visited.has(index)) {
        continue;
      }

      visited.add(index);
      component.push(index);
      adjacency[index]?.forEach((neighbor) => {
        if (!visited.has(neighbor)) {
          stack.push(neighbor);
        }
      });
    }

    components.push(component.sort((left, right) => left - right));
  });

  return components.sort((left, right) => left[0]! - right[0]!);
};

const clusterLayersFromMst = (
  size: number,
  mst: Array<{ left: number; right: number; distance: number }>,
  counts: number[],
) =>
  counts.map((targetClusters) => {
    const removeEdgeCount = Math.max(0, targetClusters - 1);
    const edges = mst.slice(0, Math.max(0, mst.length - removeEdgeCount));
    const components = connectedComponents(size, edges);
    return labelVector(size, components);
  });

export const buildClusterLayers = (
  embeddings: number[][],
  recordIds: string[],
  options: ExplorerOptions,
): LayeredClusters => {
  if (embeddings.length === 0) {
    return {
      clusterLayers: [],
      membershipStrengthLayers: [],
      clusterTree: {},
      duplicates: [],
    };
  }

  if (embeddings.length === 1) {
    return {
      clusterLayers: [[0]],
      membershipStrengthLayers: [[1]],
      clusterTree: {},
      duplicates: [],
    };
  }

  const maxLayers = options.maxLayers ?? 4;
  const minClusterSize = options.minClusterSize ?? 4;
  const graph = knnGraph(embeddings, options);
  const adjacency = neighborGraphMatrix(graph);
  const dimensions = options.embeddingDimensions ?? Math.min(8, embeddings[0]?.length ?? 8);
  const smoothed = nodeEmbedding(
    graph.normalized,
    adjacency,
    dimensions,
    options.smoothingPasses ?? 4,
    options.randomSeed ?? 13,
  );
  const mst = parallelBoruvka(smoothed);
  const counts = buildLayerCounts(embeddings.length, maxLayers, minClusterSize);
  const clusterLayers = clusterLayersFromMst(embeddings.length, mst, counts);
  const membershipStrengthLayers = clusterLayers.map((labels) =>
    membershipStrengths(graph.normalized, labels),
  );
  const clusterTree = buildClusterTree(clusterLayers);
  const duplicates = findDuplicates(
    recordIds,
    graph.normalized,
    options.duplicateSimilarityThreshold ?? 0.9995,
  );

  return {
    clusterLayers,
    membershipStrengthLayers,
    clusterTree,
    duplicates,
  };
};
