const nodeKey = (layerIndex: number, clusterId: number) =>
  `l${layerIndex}:c${clusterId}`;

export const buildClusterTree = (clusterLayers: number[][]) => {
  const tree: Record<string, string[]> = {};

  clusterLayers.forEach((labels, layerIndex) => {
    const nextLayer = clusterLayers[layerIndex + 1];
    if (!nextLayer) {
      return;
    }

    labels.forEach((clusterId, recordIndex) => {
      const parentId = nextLayer[recordIndex];
      if (parentId === undefined) {
        return;
      }

      const childKey = nodeKey(layerIndex, clusterId);
      const parentKey = nodeKey(layerIndex + 1, parentId);
      const children = tree[parentKey] ?? [];

      if (!children.includes(childKey)) {
        tree[parentKey] = [...children, childKey];
      }
    });
  });

  return tree;
};
