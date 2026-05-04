import { describe, expect, it } from "vitest";

import {
  applySelection,
  buildExplorer,
  selectionFromTreemapNode,
} from "./core";

const records = [
  { id: "a", label: "Alpha", embedding: [1, 0, 0] },
  { id: "b", label: "Alpha", embedding: [0.95, 0.05, 0] },
  { id: "c", label: "Beta", embedding: [0, 1, 0] },
  { id: "d", label: "Beta", embedding: [0.02, 0.98, 0] },
];

describe("buildExplorer", () => {
  it("builds deterministic layers and assignments", () => {
    const model = buildExplorer(records, {
      maxLayers: 3,
      randomSeed: 7,
    });

    expect(model.layers.length).toBeGreaterThan(0);
    expect(model.assignments).toHaveLength(records.length);
    expect(model.assignments[0]?.clusterIds.length).toBe(model.layers.length);
  });

  it("filters records by layer selection intersection", () => {
    const model = buildExplorer(records, {
      maxLayers: 3,
      randomSeed: 7,
    });
    const layer = model.layers[0];
    const cluster = layer?.clusters[0];

    expect(cluster).toBeDefined();

    const filtered = applySelection(model, [
      {
        layerIndex: layer!.layerIndex,
        clusterId: cluster!.clusterId,
      },
    ]);

    expect(filtered.recordIds.length).toBeGreaterThan(0);
    expect(filtered.records.every((record) => cluster!.recordIds.includes(record.id))).toBe(
      true,
    );
  });

  it("derives a full path from treemap nodes", () => {
    const model = buildExplorer(records, {
      maxLayers: 3,
      randomSeed: 7,
    });
    const firstNodeId = Object.keys(model.treemap)[0];

    expect(firstNodeId).toBeDefined();
    expect(selectionFromTreemapNode(model, firstNodeId!)).not.toHaveLength(0);
  });
});
