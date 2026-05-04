import { useMemo, useState } from "react";

import { toggleSelection } from "../explorer";
import type { ExplorerSelection } from "../types";

export const useExplorerSelection = (initialSelection: ExplorerSelection = []) => {
  const [selection, setSelection] = useState(initialSelection);

  return useMemo(
    () => ({
      selection,
      setSelection,
      toggle: (next: { layerIndex: number; clusterId: number }) =>
        setSelection((current) => toggleSelection(current, next)),
      clear: () => setSelection([]),
    }),
    [selection],
  );
};
