export const dot = (left: number[], right: number[]) =>
  left.reduce((sum, value, index) => sum + value * (right[index] ?? 0), 0);

export const magnitude = (vector: number[]) =>
  Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));

export const normalize = (vector: number[]) => {
  const size = magnitude(vector);
  if (size === 0) {
    return vector.map(() => 0);
  }

  return vector.map((value) => value / size);
};

export const cosineSimilarity = (left: number[], right: number[]) =>
  dot(left, right);

export const cosineDistance = (left: number[], right: number[]) =>
  1 - cosineSimilarity(left, right);

export const averageVectors = (vectors: number[][]) => {
  const first = vectors[0];
  if (!first) {
    return [];
  }

  const totals = first.map(() => 0);

  for (const vector of vectors) {
    vector.forEach((value, index) => {
      totals[index] = (totals[index] ?? 0) + value;
    });
  }

  return normalize(totals.map((value) => value / vectors.length));
};

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
