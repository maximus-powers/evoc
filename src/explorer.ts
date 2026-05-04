import { averageVectors } from "./math";
import { buildClusterLayers } from "./clustering";
import type {
  ExplorerCluster,
  ExplorerFilterResult,
  ExplorerModel,
  ExplorerOptions,
  ExplorerRecord,
  ExplorerSelection,
  RecordAssignment,
  TreemapNode,
} from "./types";

const nodeId = (layerIndex: number, clusterId: number) => `l${layerIndex}:c${clusterId}`;

const buildClusterLabel = <TPayload, TMetadata>(
  clusterId: number,
  records: ExplorerRecord<TPayload, TMetadata>[],
) => {
  const labels = records
    .map((record) => record.label)
    .filter((value): value is string => Boolean(value));
  const first = labels[0];

  if (!first) {
    return `Cluster ${clusterId + 1}`;
  }

  return first;
};

const buildLayers = <TPayload, TMetadata>(
  records: ExplorerRecord<TPayload, TMetadata>[],
  clusterLayers: number[][],
  membershipStrengthLayers: number[][],
  tree: Record<string, string[]>,
) =>
  clusterLayers.map((labels, layerIndex) => {
    const grouped = new Map<number, number[]>();

    labels.forEach((clusterId, recordIndex) => {
      const recordIndexes = grouped.get(clusterId) ?? [];
      recordIndexes.push(recordIndex);
      grouped.set(clusterId, recordIndexes);
    });

    const clusters = [...grouped.entries()].map(([clusterId, recordIndexes]) => {
      const clusterRecords = recordIndexes.map((recordIndex) => records[recordIndex]!).filter(Boolean);
      const currentNodeId = nodeId(layerIndex, clusterId);
      const childNodeIds = tree[currentNodeId] ?? [];
      const parentNodeIds = Object.entries(tree)
        .filter(([, children]) => children.includes(currentNodeId))
        .map(([key]) => key);

      return {
        layerIndex,
        clusterId,
        nodeId: currentNodeId,
        label: buildClusterLabel(clusterId, clusterRecords),
        count: clusterRecords.length,
        share: clusterRecords.length / records.length,
        recordIds: clusterRecords.map((record) => record.id),
        parentNodeIds,
        childNodeIds,
        centroid: averageVectors(clusterRecords.map((record) => record.embedding)),
      } satisfies ExplorerCluster;
    });

    return {
      layerIndex,
      label: `Layer ${layerIndex + 1}`,
      clusters: clusters.sort((left, right) => right.count - left.count),
    };
  });

const buildAssignments = (
  records: ExplorerRecord[],
  clusterLayers: number[][],
  membershipStrengthLayers: number[][],
) =>
  records.map((record, recordIndex) => ({
    recordId: record.id,
    clusterIds: clusterLayers.map((labels) => labels[recordIndex] ?? -1),
    membershipStrengths: membershipStrengthLayers.map(
      (strengths) => strengths[recordIndex] ?? 0,
    ),
  })) satisfies RecordAssignment[];

const buildTreemap = (layers: ExplorerModel["layers"]) => {
  const nodes = layers.flatMap((layer) =>
    layer.clusters.map((cluster) => [
      cluster.nodeId,
      {
        nodeId: cluster.nodeId,
        layerIndex: cluster.layerIndex,
        clusterId: cluster.clusterId,
        label: cluster.label,
        value: cluster.count,
        recordIds: cluster.recordIds,
        parentNodeId: cluster.parentNodeIds[0] ?? null,
        childNodeIds: cluster.childNodeIds,
      } satisfies TreemapNode,
    ]),
  );

  return Object.fromEntries(nodes);
};

const stripRecordEmbeddings = <TPayload, TMetadata>(
  records: ExplorerRecord<TPayload, TMetadata>[],
) =>
  records.map(({ embedding: _embedding, ...record }) => record);

export const buildExplorer = <TPayload, TMetadata>(
  records: ExplorerRecord<TPayload, TMetadata>[],
  options: ExplorerOptions = {},
) => {
  const embeddings = records.map((record) => record.embedding);
  const recordIds = records.map((record) => record.id);
  const layered = buildClusterLayers(embeddings, recordIds, options);
  const layers = buildLayers(
    records,
    layered.clusterLayers,
    layered.membershipStrengthLayers,
    layered.clusterTree,
  );
  const assignments = buildAssignments(
    records,
    layered.clusterLayers,
    layered.membershipStrengthLayers,
  );
  const treemap = buildTreemap(layers);

  return {
    records: stripRecordEmbeddings(records),
    layers,
    tree: layered.clusterTree,
    treemap,
    assignments,
    duplicates: layered.duplicates,
  } satisfies ExplorerModel<TPayload, TMetadata>;
};

const selectedNodeIds = (selection: ExplorerSelection) =>
  selection.map((item) => nodeId(item.layerIndex, item.clusterId));

export const applySelection = <TPayload, TMetadata>(
  model: ExplorerModel<TPayload, TMetadata>,
  selection: ExplorerSelection,
) => {
  if (selection.length === 0) {
    return {
      recordIds: model.records.map((record) => record.id),
      records: model.records,
      matchingNodeIds: [],
    } satisfies ExplorerFilterResult<TPayload, TMetadata>;
  }

  const selections = selection.map((item) => {
    const cluster = model.layers[item.layerIndex]?.clusters.find(
      (candidate) => candidate.clusterId === item.clusterId,
    );

    return new Set(cluster?.recordIds ?? []);
  });

  const recordIds = model.records
    .map((record) => record.id)
    .filter((recordId) => selections.every((selected) => selected.has(recordId)));

  return {
    recordIds,
    records: model.records.filter((record) => recordIds.includes(record.id)),
    matchingNodeIds: selectedNodeIds(selection),
  } satisfies ExplorerFilterResult<TPayload, TMetadata>;
};

export const selectionFromTreemapNode = (
  model: ExplorerModel,
  treemapNodeId: string,
) => {
  const path = [] as ExplorerSelection;
  let currentNode = model.treemap[treemapNodeId];

  while (currentNode) {
    path.push({
      layerIndex: currentNode.layerIndex,
      clusterId: currentNode.clusterId,
    });

    if (!currentNode.parentNodeId) {
      break;
    }

    currentNode = model.treemap[currentNode.parentNodeId];
  }

  return path.sort((left, right) => left.layerIndex - right.layerIndex);
};

export const clearSelectionAtLayer = (
  selection: ExplorerSelection,
  layerIndex: number,
) => selection.filter((item) => item.layerIndex !== layerIndex);

export const toggleSelection = (
  selection: ExplorerSelection,
  next: { layerIndex: number; clusterId: number },
) => {
  const existing = selection.find((item) => item.layerIndex === next.layerIndex);
  if (existing?.clusterId === next.clusterId) {
    return clearSelectionAtLayer(selection, next.layerIndex);
  }

  return [
    ...clearSelectionAtLayer(selection, next.layerIndex),
    next,
  ].sort((left, right) => left.layerIndex - right.layerIndex);
};
