import { applySelection } from "../explorer";
import type { ExplorerModel, ExplorerSelection } from "../types";
import { HierarchyTreemap } from "./hierarchy-treemap";
import { LayerBandNavigator } from "./layer-band-navigator";

type Props = {
  model: ExplorerModel;
  selection: ExplorerSelection;
  onSelectionChange: (selection: ExplorerSelection) => void;
  className?: string;
};

export const EmbeddingExplorer = ({
  model,
  selection,
  onSelectionChange,
  className,
}: Props) => {
  const filtered = applySelection(model, selection);

  return (
    <div className={["evoc-explorer", className].filter(Boolean).join(" ")}>
      <div className="evoc-explorer-header">
        <div>
          <div className="evoc-title">Embedding Explorer</div>
          <div className="evoc-subtitle">
            {filtered.recordIds.length} / {model.records.length} records selected
          </div>
        </div>
        <button
          type="button"
          className="evoc-clear"
          onClick={() => onSelectionChange([])}
        >
          Clear
        </button>
      </div>
      <div className="evoc-explorer-body">
        <HierarchyTreemap
          model={model}
          selection={selection}
          onSelectionChange={onSelectionChange}
        />
        <LayerBandNavigator
          layers={model.layers}
          selection={selection}
          onSelectionChange={onSelectionChange}
        />
      </div>
    </div>
  );
};
