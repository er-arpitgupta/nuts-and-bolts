import { fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@nb/test-utils/render";
import { DataTable, type Column } from "./DataTable";
import { computePlacement } from "./floating";
import { Field } from "./Form";
import { Img } from "./Media";
import { QuantityStepper } from "./QuantityStepper";
import { Select } from "./Select";

describe("Img", () => {
  it("shows the low-res placeholder until the full image loads, then removes it", () => {
    const { container } = renderWithProviders(
      <Img src="/full.webp" placeholderSrc="/thumb.webp" alt="Bolt" />
    );
    const full = screen.getByRole("img", { name: "Bolt" });
    expect(container.querySelector('img[src="/thumb.webp"]')).toBeInTheDocument();
    // Painted progressively: never hidden while it downloads.
    expect(full).not.toHaveClass("opacity-0");
    fireEvent.load(full);
    expect(container.querySelector('img[src="/thumb.webp"]')).not.toBeInTheDocument();
  });

  it("keeps the placeholder if the full image fails, and calls the caller's handlers", () => {
    const onError = vi.fn();
    const { container } = renderWithProviders(
      <Img src="/full.webp" placeholderSrc="/thumb.webp" alt="Bolt" onError={onError} />
    );
    fireEvent.error(screen.getByRole("img", { name: "Bolt" }));
    expect(onError).toHaveBeenCalledOnce();
    expect(container.querySelector('img[src="/thumb.webp"]')).toBeInTheDocument();
  });

  it("loads CDN images from the site's mirror and falls back to the CDN if it is missing", () => {
    vi.stubEnv("VITE_IMAGE_MIRROR", "on");
    const cdn = "https://cdn.dummyjson.com/product-images/beauty/mascara/thumbnail.webp";
    const onError = vi.fn();
    renderWithProviders(<Img src={cdn} alt="Mascara" onError={onError} />);
    const image = screen.getByRole("img", { name: "Mascara" });
    expect(image).toHaveAttribute("src", "/img/product-images/beauty/mascara/thumbnail.webp");
    fireEvent.error(image);
    expect(image).toHaveAttribute("src", cdn);
    expect(onError).not.toHaveBeenCalled();
    fireEvent.error(image);
    expect(onError).toHaveBeenCalledOnce();
  });
});

const viewport = { width: 1000, height: 800 };
const box = (left: number, top: number, width = 100, height = 40) => ({
  left,
  top,
  width,
  right: left + width,
  bottom: top + height,
});

describe("computePlacement", () => {
  it("opens below the anchor when it fits", () => {
    expect(
      computePlacement({ anchor: box(100, 100), panel: { width: 200, height: 300 }, viewport })
    ).toEqual({ top: 146, left: 100, maxHeight: null, side: "bottom" });
  });

  it("flips above when there is more room there, and caps the height when neither side fits", () => {
    const flipped = computePlacement({
      anchor: box(100, 600),
      panel: { width: 200, height: 300 },
      viewport,
    });
    expect(flipped).toMatchObject({ side: "top", top: 294, maxHeight: null });
    const capped = computePlacement({
      anchor: box(100, 380),
      panel: { width: 200, height: 700 },
      viewport,
    });
    expect(capped).toMatchObject({ side: "bottom", top: 426, maxHeight: 366 });
  });

  it("keeps the panel inside the viewport and mirrors end alignment in RTL", () => {
    const anchor = box(900, 100, 80);
    expect(computePlacement({ anchor, panel: { width: 300, height: 100 }, viewport }).left).toBe(
      692
    );
    expect(
      computePlacement({
        anchor: box(20, 100),
        panel: { width: 300, height: 100 },
        viewport,
        align: "end",
      }).left
    ).toBe(8);
    expect(
      computePlacement({
        anchor: box(400, 100),
        panel: { width: 300, height: 100 },
        viewport,
        align: "end",
        rtl: true,
      }).left
    ).toBe(400);
  });
});

function TermsSelect() {
  const [value, setValue] = useState("NET30");
  return (
    <>
      <Field label="Payment terms">
        <Select
          value={value}
          onValueChange={setValue}
          options={[
            { value: "PREPAID", label: "Prepaid" },
            { value: "NET30", label: "Net 30" },
            { value: "NET45", label: "Net 45", disabled: true },
            { value: "NET60", label: "Net 60" },
          ]}
        />
      </Field>
      <output>{value}</output>
    </>
  );
}

describe("Select", () => {
  it("is labelled by its field and chooses with the keyboard, skipping disabled options", async () => {
    const { user } = renderWithProviders(<TermsSelect />);
    const combobox = screen.getByRole("combobox", { name: "Payment terms" });
    expect(combobox).toHaveTextContent("Net 30");
    combobox.focus();
    await user.keyboard("{ArrowDown}");
    expect(combobox).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Net 30" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByText("NET60", { selector: "output" })).toBeInTheDocument();
    expect(combobox).toHaveAttribute("aria-expanded", "false");
  });

  it("jumps by typing, closes on Escape without choosing, and chooses with a click", async () => {
    const { user } = renderWithProviders(<TermsSelect />);
    const combobox = screen.getByRole("combobox", { name: "Payment terms" });
    combobox.focus();
    await user.keyboard("p");
    expect(combobox).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Prepaid" }).id
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByText("NET30", { selector: "output" })).toBeInTheDocument();
    await user.click(combobox);
    await user.click(screen.getByRole("option", { name: "Prepaid" }));
    expect(screen.getByText("PREPAID", { selector: "output" })).toBeInTheDocument();
  });
});

function Stepper({ normalize }: { normalize?: (raw: string) => number | null }) {
  const [value, setValue] = useState(12);
  return (
    <>
      <QuantityStepper
        value={value}
        onChange={setValue}
        min={12}
        step={6}
        normalize={normalize}
        label="Quantity for Bolt"
      />
      <output>{value}</output>
    </>
  );
}

describe("QuantityStepper", () => {
  it("steps by the pack size and never goes below the minimum", async () => {
    const { user } = renderWithProviders(<Stepper />);
    const decrease = screen.getByRole("button", { name: "Decrease quantity" });
    expect(decrease).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(screen.getByRole("status")).toHaveTextContent("18");
  });

  it("commits typed input on blur, normalised, and restores the value for invalid input", async () => {
    const { user } = renderWithProviders(<Stepper />);
    const input = screen.getByRole("textbox", { name: "Quantity for Bolt" });
    await user.clear(input);
    await user.type(input, "13");
    expect(screen.getByRole("status")).toHaveTextContent("12");
    await user.tab();
    expect(screen.getByRole("status")).toHaveTextContent("18");

    await user.clear(input);
    await user.tab();
    expect(input).toHaveValue("18");
  });

  it("uses a custom normaliser on Enter", async () => {
    const { user } = renderWithProviders(
      <Stepper normalize={(raw) => (Number(raw) > 100 ? 100 : Number(raw))} />
    );
    const input = screen.getByRole("textbox", { name: "Quantity for Bolt" });
    await user.clear(input);
    await user.type(input, "500{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("100");
  });
});

interface Row {
  id: string;
  name: string;
  total: number;
}

const columns: Array<Column<Row>> = [
  { id: "name", header: "Name", cell: (row) => row.name, sortable: true },
  { id: "total", header: "Total", cell: (row) => row.total, sortable: true, align: "end" },
];

describe("DataTable", () => {
  it("renders a card list on small screens with every visible column", () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      ...matchMedia(query),
      matches: false,
    })) as typeof window.matchMedia;
    renderWithProviders(
      <DataTable
        caption="Orders"
        columns={columns}
        rows={[{ id: "1", name: "Bolt", total: 5 }]}
        getRowId={(row) => row.id}
      />
    );
    const list = screen.getByRole("list", { name: "Orders" });
    expect(within(list).getByText("Bolt")).toBeInTheDocument();
    expect(within(list).getByText("Total")).toBeInTheDocument();
    window.matchMedia = matchMedia;
  });

  it("shows the empty state when there are no rows", () => {
    renderWithProviders(
      <DataTable
        caption="Orders"
        columns={columns}
        rows={[]}
        getRowId={(row) => row.id}
        empty={<p>Nothing yet</p>}
      />
    );
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });

  it("exposes sort state with aria-sort on wide screens", async () => {
    const sorted: string[] = [];
    const { user } = renderWithProviders(
      <DataTable
        caption="Orders"
        columns={columns}
        rows={[{ id: "1", name: "Bolt", total: 5 }]}
        getRowId={(row) => row.id}
        sort={{ id: "total", dir: "desc" }}
        onSort={(id) => sorted.push(id)}
      />
    );
    expect(screen.getByRole("columnheader", { name: /Total/ })).toHaveAttribute(
      "aria-sort",
      "descending"
    );
    expect(screen.getByRole("columnheader", { name: /Name/ })).toHaveAttribute("aria-sort", "none");
    await user.click(screen.getByRole("button", { name: /Name/ }));
    expect(sorted).toEqual(["name"]);
  });
});
