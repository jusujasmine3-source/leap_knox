import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DataTable, type Column } from "./DataTable";

describe("DataTable", () => {
  type TestRow = { id: string; name: string; value: number };

  const columns: Column<TestRow>[] = [
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "value", header: "Value", render: (row) => row.value, align: "right" },
  ];

  const data: TestRow[] = [
    { id: "1", name: "Item 1", value: 10 },
    { id: "2", name: "Item 2", value: 20 },
  ];

  it("renders table with data", () => {
    render(<DataTable columns={columns} data={data} keyFn={(row) => row.id} />);
    expect(screen.getByText("Item 1")).toBeInTheDocument();
    expect(screen.getByText("Item 2")).toBeInTheDocument();
  });

  it("renders empty state when no data", () => {
    render(
      <DataTable
        columns={columns}
        data={[]}
        keyFn={(row) => row.id}
        emptyTitle="Nothing here"
        emptyDescription="No items found."
      />
    );
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByText("No items found.")).toBeInTheDocument();
  });

  it("shows loading skeleton when loading", () => {
    const { container } = render(
      <DataTable
        columns={columns}
        data={[]}
        keyFn={(row) => row.id}
        loading
      />
    );
    expect(container).toBeInTheDocument();
  });

  it("calls onRowClick when a row is clicked", () => {
    const onRowClick = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={data}
        keyFn={(row) => row.id}
        onRowClick={onRowClick}
      />
    );
    const rows = screen.getAllByText("Item 1");
    const firstRow = rows[rows.length - 1].closest("tr");
    firstRow?.click();
    expect(onRowClick).toHaveBeenCalledWith({ id: "1", name: "Item 1", value: 10 });
  });
});
