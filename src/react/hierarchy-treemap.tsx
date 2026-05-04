import { useMemo } from "react";

import { selectionFromTreemapNode } from "../explorer";
import type { ExplorerModel, ExplorerSelection, TreemapNode } from "../types";

type Props = {
  model: ExplorerModel;
  selection: ExplorerSelection;
  onSelectionChange: (selection: ExplorerSelection) => void;
  className?: string;
};

type Rect = {
  node: TreemapNode;
  x: number;
  y: number;
  width: number;
  height: number;
};

const layoutChildren = (
  model: ExplorerModel,
  nodeIds: string[],
  x: number,
  y: number,
  width: number,
  height: number,
  horizontal: boolean,
): Rect[] => {
  const nodes = nodeIds
    .map((nodeId) => model.treemap[nodeId])
    .filter((node): node is TreemapNode => Boolean(node));
  const total = nodes.reduce((sum, node) => sum + node.value, 0);

  if (total === 0) {
    return [];
  }

  let cursor = 0;

  return nodes.flatMap((node) => {
    const share = node.value / total;
    const nextWidth = horizontal ? width * share : width;
    const nextHeight = horizontal ? height : height * share;
    const nextX = horizontal ? x + cursor : x;
    const nextY = horizontal ? y : y + cursor;
    cursor += horizontal ? nextWidth : nextHeight;

    const current = {
      node,
      x: nextX,
      y: nextY,
      width: nextWidth,
      height: nextHeight,
    };

    return [
      current,
      ...layoutChildren(
        model,
        node.childNodeIds,
        nextX + 1,
        nextY + 1,
        Math.max(nextWidth - 2, 0),
        Math.max(nextHeight - 2, 0),
        !horizontal,
      ),
    ];
  });
};

export const HierarchyTreemap = ({
  model,
  selection,
  onSelectionChange,
  className,
}: Props) => {
  const roots = useMemo(() => {
    const topLayer = model.layers[model.layers.length - 1];
    return topLayer?.clusters.map((cluster) => cluster.nodeId) ?? [];
  }, [model.layers]);

  const rects = useMemo(
    () => layoutChildren(model, roots, 0, 0, 100, 100, true),
    [model, roots],
  );
  const selectedIds = new Set(
    selection.map((item) => `l${item.layerIndex}:c${item.clusterId}`),
  );

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={["evoc-treemap", className].filter(Boolean).join(" ")}
    >
      {rects.map((rect) => (
        <g key={rect.node.nodeId}>
          <rect
            x={rect.x}
            y={rect.y}
            width={rect.width}
            height={rect.height}
            className={selectedIds.has(rect.node.nodeId) ? "is-selected" : ""}
            onClick={() =>
              onSelectionChange(selectionFromTreemapNode(model, rect.node.nodeId))
            }
          />
          {rect.width > 12 && rect.height > 8 ? (
            <text x={rect.x + 2} y={rect.y + 5}>
              {rect.node.label}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
};
