import { Fragment } from "react";

import { toggleSelection } from "../explorer";
import type { ExplorerLayer, ExplorerSelection } from "../types";

type Props = {
  layers: ExplorerLayer[];
  selection: ExplorerSelection;
  onSelectionChange: (selection: ExplorerSelection) => void;
  className?: string;
};

const isSelected = (
  selection: ExplorerSelection,
  layerIndex: number,
  clusterId: number,
) =>
  selection.some(
    (item) => item.layerIndex === layerIndex && item.clusterId === clusterId,
  );

export const LayerBandNavigator = ({
  layers,
  selection,
  onSelectionChange,
  className,
}: Props) => (
  <div className={["evoc-layer-bands", className].filter(Boolean).join(" ")}>
    {layers.map((layer) => (
      <div key={layer.layerIndex} className="evoc-layer-column">
        <div className="evoc-layer-title">{layer.label}</div>
        <div className="evoc-layer-list">
          {layer.clusters.map((cluster) => (
            <Fragment key={cluster.nodeId}>
              <button
                type="button"
                className={[
                  "evoc-band",
                  isSelected(selection, layer.layerIndex, cluster.clusterId)
                    ? "is-selected"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{ flexGrow: Math.max(cluster.count, 1) }}
                onClick={() =>
                  onSelectionChange(
                    toggleSelection(selection, {
                      layerIndex: layer.layerIndex,
                      clusterId: cluster.clusterId,
                    }),
                  )
                }
              >
                <span className="evoc-band-label">{cluster.label}</span>
                <span className="evoc-band-count">{cluster.count}</span>
              </button>
            </Fragment>
          ))}
        </div>
      </div>
    ))}
  </div>
);
