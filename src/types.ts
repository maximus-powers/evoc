export type ExplorerRecord<TPayload = unknown, TMetadata = unknown> = {
  id: string;
  embedding: number[];
  label?: string;
  metadata?: TMetadata;
  payload?: TPayload;
};

export type ExplorerSourceRecord<TPayload = unknown, TMetadata = unknown> = Omit<
  ExplorerRecord<TPayload, TMetadata>,
  "embedding"
>;

export type ExplorerOptions = {
  maxLayers?: number;
  minClusterSize?: number;
  neighborCount?: number;
  embeddingDimensions?: number;
  smoothingPasses?: number;
  randomSeed?: number;
  duplicateSimilarityThreshold?: number;
};

export type ExplorerSelection = Array<{
  layerIndex: number;
  clusterId: number;
}>;

export type ExplorerCluster = {
  layerIndex: number;
  clusterId: number;
  nodeId: string;
  label: string;
  count: number;
  share: number;
  recordIds: string[];
  parentNodeIds: string[];
  childNodeIds: string[];
  centroid: number[];
};

export type ExplorerLayer = {
  layerIndex: number;
  label: string;
  clusters: ExplorerCluster[];
};

export type TreemapNode = {
  nodeId: string;
  layerIndex: number;
  clusterId: number;
  label: string;
  value: number;
  recordIds: string[];
  parentNodeId: string | null;
  childNodeIds: string[];
};

export type RecordAssignment = {
  recordId: string;
  clusterIds: number[];
  membershipStrengths: number[];
};

export type ExplorerDuplicate = {
  leftId: string;
  rightId: string;
  similarity: number;
};

export type ExplorerModel<TPayload = unknown, TMetadata = unknown> = {
  records: ExplorerSourceRecord<TPayload, TMetadata>[];
  layers: ExplorerLayer[];
  tree: Record<string, string[]>;
  treemap: Record<string, TreemapNode>;
  assignments: RecordAssignment[];
  duplicates: ExplorerDuplicate[];
};

export type ExplorerFilterResult<TPayload = unknown, TMetadata = unknown> = {
  recordIds: string[];
  records: ExplorerSourceRecord<TPayload, TMetadata>[];
  matchingNodeIds: string[];
};

export type LayeredClusters = {
  clusterLayers: number[][];
  membershipStrengthLayers: number[][];
  clusterTree: Record<string, string[]>;
  duplicates: ExplorerDuplicate[];
};
