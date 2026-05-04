import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { buildExplorer } from "./core";
import { EmbeddingExplorer } from "./react";

describe("EmbeddingExplorer", () => {
  it("emits selection changes", () => {
    const model = buildExplorer(
      [
        { id: "a", label: "Alpha", embedding: [1, 0, 0] },
        { id: "b", label: "Beta", embedding: [0, 1, 0] },
      ],
      { randomSeed: 5 },
    );
    const onSelectionChange = vi.fn();

    render(
      <EmbeddingExplorer
        model={model}
        selection={[]}
        onSelectionChange={onSelectionChange}
      />,
    );

    fireEvent.click(screen.getAllByRole("button")[1]!);
    expect(onSelectionChange).toHaveBeenCalled();
  });
});
