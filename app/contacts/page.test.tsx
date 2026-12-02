// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ContactsPage from "./page";

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({ order: async () => ({ data: [], error: null }) }),
    }),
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
    expect(backLink).toHaveAttribute("href", "/dashboard");
    expect(backLink.querySelector("svg.lucide-arrow-left")).toBeInTheDocument();
  });
});
