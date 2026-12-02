// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ContactsPage from "./page";

const mockClients = vi.hoisted(() => [
  {
    id: "c1",
    user_id: "u1",
    name: "Jane Doe",
    email: "jane@example.com",
    phone: "555-0100",
    address: "1 Main St",
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
  },
]);

const mockJobs = vi.hoisted(() => [
  {
    id: "j1",
    client_id: "c1",
    title: "Kitchen Remodel",
    description: "Replace cabinets",
    amount: 4500,
    status: "pending",
    billed: false,
    paid: false,
    started_at: "2026-11-18",
    payment_due_at: null,
    created_at: "2026-11-18T00:00:00Z",
  },
]);

const mockDatabase = vi.hoisted(() => ({
  update: vi.fn(async (...args: unknown[]) => {
    void args;
    return { error: null };
  }),
}));

const mockExport = vi.hoisted(() => ({
  appendSheet: vi.fn(),
  writeFile: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        order: async () => ({
          data: table === "clients"
            ? [...mockClients].sort((first, second) => first.name.localeCompare(second.name, undefined, { sensitivity: "base" }))
            : mockJobs,
          error: null,
        }),
        update: (values: Record<string, unknown>) => ({
          eq: (column: string, id: string) => mockDatabase.update(table, values, column, id),
        }),
      };
      return query;
    },
  }),
}));

vi.mock("xlsx", () => ({
  utils: {
    book_new: () => ({}),
    aoa_to_sheet: (rows: unknown[][]) => ({ rows }),
    book_append_sheet: mockExport.appendSheet,
  },
  writeFile: mockExport.writeFile,
}));

vi.mock("@/components/use-craftdesk-theme", () => ({
  useCraftDeskTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

beforeEach(() => {
  mockClients.splice(0, mockClients.length, {
    id: "c1",
    user_id: "u1",
    name: "Jane Doe",
    email: "jane@example.com",
    phone: "555-0100",
    address: "1 Main St",
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
  });
  mockJobs.splice(0, mockJobs.length, {
    id: "j1",
    client_id: "c1",
    title: "Kitchen Remodel",
    description: "Replace cabinets",
    amount: 4500,
    status: "pending",
    billed: false,
    paid: false,
    started_at: "2026-11-18",
    payment_due_at: null,
    created_at: "2026-11-18T00:00:00Z",
  });
  window.history.replaceState(null, "", "/contacts");
  mockDatabase.update.mockClear();
  mockExport.appendSheet.mockClear();
  mockExport.writeFile.mockClear();
});

afterEach(() => {
  cleanup();
});

describe("client directory layout", () => {
  it("places desktop content in the grid column beside the fixed sidebar", () => {
    render(<ContactsPage />);
    expect(screen.getByRole("main").parentElement).toHaveClass("lg:col-start-2");
  });

  it("provides a clear back arrow to the dashboard", () => {
    render(<ContactsPage />);
    const backLink = screen
      .getAllByRole("link", { name: "Back to dashboard" })
      .find((link) => link.querySelector("svg.lucide-arrow-left"));
    if (!backLink) throw new Error("Expected a back-to-dashboard link with a left arrow");
    expect(backLink).toHaveAttribute("href", "/dashboard#overview");
    expect(backLink.querySelector("svg.lucide-arrow-left")).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Dashboard" }).some(
        (link) => link.getAttribute("href") === "/dashboard#overview",
      ),
    ).toBe(true);
  });

  it("opens a requested client dashboard from the sidebar shortcut", async () => {
    window.history.replaceState(null, "", "/contacts?clientId=c1");
    render(<ContactsPage />);

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Jane Doe's jobs" })).toBeInTheDocument(),
    );
    expect(screen.getByText("Client dashboard")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export client data" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit client details" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Kitchen Remodel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark as billed" })).toBeInTheDocument();
    expect(window.location.search).toBe("");

    const sidebarNavigation = within(screen.getAllByRole("group", { name: "Client navigation" })[0]);
    const allClientsInSidebar = sidebarNavigation.getByRole("button", { name: "All clients" });
    expect(allClientsInSidebar).not.toHaveAttribute("aria-current", "page");
    expect(allClientsInSidebar.closest('[aria-label="Client list"]')).toBeNull();

    fireEvent.click(allClientsInSidebar);
    await waitFor(() => expect(sidebarNavigation.getByRole("button", { name: "All clients" })).toHaveAttribute("aria-current", "page"));
    await waitFor(() => expect(screen.getAllByRole("heading", { name: "Your clients" }).length).toBeGreaterThan(0));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Jane Doe's jobs" })).not.toBeInTheDocument());
  });

  it("keeps clients alphabetical and opens the exact client selected", async () => {
    mockClients.splice(
      0,
      mockClients.length,
      { id: "c-ed", user_id: "u1", name: "Ed", email: "ed@example.com", phone: "555-0101", address: "1 Ed St", notes: null, created_at: "2026-03-01" },
      { id: "c-eddy", user_id: "u1", name: "Eddy", email: "eddy@example.com", phone: "555-0102", address: "1 Eddy St", notes: null, created_at: "2026-01-01" },
      { id: "c-edd", user_id: "u1", name: "Edd", email: "edd@example.com", phone: "555-0103", address: "1 Edd St", notes: null, created_at: "2026-02-01" },
    );
    render(<ContactsPage />);

    const clientList = within(screen.getAllByRole("group", { name: "Client list" })[0]);
    await waitFor(() =>
      expect(clientList.getAllByRole("button").map((client) => client.textContent)).toEqual(["Ed", "Edd", "Eddy"]),
    );

    fireEvent.click(screen.getByRole("button", { name: "Open Ed dashboard" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Ed's jobs" })).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Ed", level: 1 })).toBeInTheDocument();
  });

  it("exports the selected client's details and jobs to a workbook", async () => {
    window.history.replaceState(null, "", "/contacts?clientId=c1");
    render(<ContactsPage />);
    await screen.findByRole("heading", { name: "Jane Doe's jobs" });

    fireEvent.click(screen.getByRole("button", { name: "Export client data" }));

    await waitFor(() => expect(mockExport.writeFile).toHaveBeenCalledWith(expect.anything(), "jane-doe-data.xlsx"));
    expect(mockExport.appendSheet).toHaveBeenCalledTimes(2);
    expect(mockExport.appendSheet.mock.calls.map((call) => call[2])).toEqual(["Client", "Jobs"]);
  });

  it("saves edits to every client contact field", async () => {
    window.history.replaceState(null, "", "/contacts?clientId=c1");
    render(<ContactsPage />);
    await screen.findByRole("heading", { name: "Jane Doe's jobs" });
    fireEvent.click(screen.getByRole("button", { name: "Edit client details" }));

    fireEvent.change(screen.getByLabelText("Client name"), { target: { value: "Jane Smith" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "jane.smith@example.com" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "555-0199" } });
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "2 Main St" } });
    fireEvent.change(screen.getByLabelText("Notes"), { target: { value: "Preferred email" } });
    fireEvent.click(screen.getByRole("button", { name: "Save client details" }));

    await screen.findByRole("heading", { name: "Jane Smith's jobs" });
    expect(mockDatabase.update).toHaveBeenCalledWith("clients", expect.objectContaining({
      name: "Jane Smith",
      email: "jane.smith@example.com",
      phone: "555-0199",
      address: "2 Main St",
      notes: "Preferred email",
    }), "id", "c1");
  });

  it("saves edits to job details and marks a job as billed", async () => {
    window.history.replaceState(null, "", "/contacts?clientId=c1");
    render(<ContactsPage />);
    await screen.findByRole("heading", { name: "Jane Doe's jobs" });
    fireEvent.click(screen.getByRole("button", { name: "Edit Kitchen Remodel" }));
    const jobEditor = screen.getByRole("dialog", { name: "Edit Kitchen Remodel" });

    fireEvent.change(within(jobEditor).getByLabelText("Job title"), { target: { value: "Kitchen Cabinet Install" } });
    fireEvent.change(within(jobEditor).getByLabelText("Price"), { target: { value: "5200" } });
    fireEvent.change(within(jobEditor).getByLabelText("Description"), { target: { value: "Install new cabinets" } });
    fireEvent.click(within(jobEditor).getByRole("button", { name: "Save job details" }));

    await screen.findByRole("heading", { name: "Kitchen Cabinet Install" });
    expect(mockDatabase.update).toHaveBeenCalledWith("jobs", expect.objectContaining({
      title: "Kitchen Cabinet Install",
      amount: 5200,
      description: "Install new cabinets",
    }), "id", "j1");

    fireEvent.click(screen.getByRole("button", { name: "Mark as billed" }));
    await screen.findByRole("button", { name: "Billed" });
    expect(mockDatabase.update).toHaveBeenCalledWith("jobs", { billed: true }, "id", "j1");
  });
});
