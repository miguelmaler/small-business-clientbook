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

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        order: async () => ({ data: table === "clients" ? mockClients : [], error: null }),
      };
      return query;
    },
  }),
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
  window.history.replaceState(null, "", "/contacts");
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
});
