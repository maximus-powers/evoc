import { cosineDistance } from "./math";

export type MstEdge = {
  left: number;
  right: number;
  distance: number;
};

export const parallelBoruvka = (embeddings: number[][]) => {
  const size = embeddings.length;
  if (size <= 1) {
    return [] as MstEdge[];
  }

  const visited = new Set<number>([0]);
  const edges: MstEdge[] = [];

  while (visited.size < size) {
    const candidates = [...visited].flatMap((source) =>
      embeddings.map((targetVector, target) => {
        if (visited.has(target)) {
          return null;
        }

        return {
          left: source,
          right: target,
          distance: cosineDistance(embeddings[source]!, targetVector),
        };
      }),
    );

    const next = candidates
      .filter((value): value is MstEdge => value !== null)
      .sort((left, right) => left.distance - right.distance)[0];

    if (!next) {
      break;
    }

    edges.push(next);
    visited.add(next.right);
  }

  return edges.sort((left, right) => left.distance - right.distance);
};
