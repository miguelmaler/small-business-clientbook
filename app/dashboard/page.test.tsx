// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "./page";

type Result = { data?: unknown; error?: { message: string } | null };

/** What the fake Supabase returns. Tests overwrite fields before rendering. */
const db = vi.hoisted(() => ({
  jobs: { data: [], error: null } as Result,
  clients: { data: [], error: null } as Result,
  insert: { error: null } as Result,
  update: { error: null } as Result,
  user: null as null | { id: string; email?: string; user_metadata?: Record<string, string> },
}));

const spies = vi.hoisted(() => ({
  insert: vi.fn(),
  update: vi.fn(),
  updateEq: vi.fn(),
  select: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: db.user } }),
      mfa: { listFactors: async () => ({ data: { totp: [] }, error: null }) },
    },
    from: (table: "jobs" | "clients") => ({
      select: (...args: unknown[]) => {
        spies.select(table, ...args);
        return table === "jobs"
          ? { order: async () => db.jobs }
          : Promise.resolve(db.clients);
      },
      insert: async (rows: unknown) => {
        spies.insert(rows);
        return db.insert;
      },
      update: (changes: unknown) => {
        spies.update(changes);
        return {
          eq: async (column: string, value: string) => {
            spies.updateEq(column, value);
            return db.update;
          },
        };
      },
    }),
  }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

const job = (overrides: Record<string, unknown>) => ({
  id: "j1",
  user_id: "u1",
  client_id: "c1",
  title: "Kitchen remodel",
  description: "New cabinets",
  status: "pending",
  amount: 100,
  billed: false,
  paid: false,
  created_at: "2026-11-01T00:00:00Z",
  ...overrides,
});

const jobs = [
  job({ id: "j1", title: "Kitchen remodel", amount: 1250.5 }),
  job({ id: "j2", title: "Deck repair", status: "done", amount: 300, description: null }),
  job({ id: "j3", title: "Fence install", status: "done", paid: true, billed: true, amount: 2000 }),
  job({ id: "j4", title: "Roof patch", status: "done", paid: true, billed: true, amount: 49.99 }),
];

const clients = [
  { id: "c1", name: "Jane Doe" },
  { id: "c2", name: "Acme Builders" },
];

/** Controls prefers-reduced-motion. Reduced motion skips the 700ms paid animation. */
function setReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

async function renderDashboard() {
  const user = userEvent.setup();
  render(<DashboardPage />);
  await waitFor(() => expect(screen.queryByText("Loading your jobs…")).not.toBeInTheDocument());
  return user;
}

/** The value shown on a summary card, found by its label. */
function stat(label: string) {
  return screen.getByText(label).closest("article")!.querySelector("p.mt-5")!.textContent;
}

function jobRow(title: string) {
  return screen.getByRole("heading", { name: title, level: 3 }).closest("article")!;
}

const sidebar = () => screen.getByRole("navigation", { name: "Main navigation" });

beforeEach(() => {
  db.jobs = { data: jobs, error: null };
  db.clients = { data: clients, error: null };
  db.insert = { error: null };
  db.update = { error: null };
  db.user = { id: "user-1", email: "jane@example.com", user_metadata: { full_name: "Jane Doe" } };
  Object.values(spies).forEach((spy) => spy.mockReset());
  setReducedMotion(true);
  window.localStorage.clear();
  window.history.replaceState(null, "", "/dashboard");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("overview", () => {
  it("places desktop content in the grid column beside the fixed sidebar", async () => {
    await renderDashboard();
    expect(screen.getByRole("main").parentElement).toHaveClass("lg:col-start-2");
  });

  it("shows a loading message until the data arrives", async () => {
    render(<DashboardPage />);
    expect(screen.getByText("Loading your jobs…")).toBeInTheDocument();
    expect(await screen.findByText("Kitchen remodel")).toBeInTheDocument();
  });

  it("loads jobs newest first and the user's clients", async () => {
    await renderDashboard();
    expect(spies.select).toHaveBeenCalledWith("jobs", "*");
    expect(spies.select).toHaveBeenCalledWith("clients", "id, name");
  });

  it("summarizes clients, jobs in progress, and paid revenue", async () => {
    await renderDashboard();
    expect(stat("Total clients")).toBe("2");
    expect(stat("Jobs in progress")).toBe("1");
    expect(stat("Total paid revenue")).toBe("$2,049.99");
  });

  it("switches both dashboard shortcuts to the matching quick-entry form and scrolls to it", async () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });
    const user = await renderDashboard();

    await user.click(screen.getByRole("button", { name: "Add a client" }));
    expect(screen.getByRole("heading", { name: "Add a client", level: 2 })).toBeInTheDocument();
    expect(window.location.hash).toBe("#quick-entry-client");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());

    await user.click(screen.getByRole("button", { name: "Add a job" }));
    expect(screen.getByRole("heading", { name: "Add a job", level: 2 })).toBeInTheDocument();
    expect(window.location.hash).toBe("#quick-entry-job");
    await waitFor(() => expect(scrollIntoView.mock.calls.length).toBeGreaterThan(1));
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: "smooth", block: "start" });
  });

  it("labels each job by its payment and work status", async () => {
    await renderDashboard();
    expect(within(jobRow("Kitchen remodel")).getByText("In progress")).toBeInTheDocument();
    expect(within(jobRow("Deck repair")).getByText("Completed")).toBeInTheDocument();
    expect(within(jobRow("Fence install")).getAllByText("Paid")).toHaveLength(2); // badge + button
  });

  it("shows each job's description and amount", async () => {
    await renderDashboard();
    expect(within(jobRow("Kitchen remodel")).getByText("New cabinets")).toBeInTheDocument();
    expect(within(jobRow("Kitchen remodel")).getByText("$1,250.50")).toBeInTheDocument();
    expect(within(jobRow("Deck repair")).getByText("No description added")).toBeInTheDocument();
  });

  it("shows an empty state when there are no jobs", async () => {
    db.jobs = { data: [], error: null };
    await renderDashboard();
    expect(screen.getByText("No jobs recorded yet")).toBeInTheDocument();
    expect(stat("Jobs in progress")).toBe("0");
    expect(stat("Total paid revenue")).toBe("$0.00");
  });

  it("falls back to empty lists when loading fails", async () => {
    db.jobs = { data: null, error: { message: "boom" } };
    db.clients = { data: null, error: { message: "boom" } };
    await renderDashboard();
    expect(screen.getByText("No jobs recorded yet")).toBeInTheDocument();
    expect(stat("Total clients")).toBe("0");
  });

  it("lists the user's clients in the new job form", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Add a job" }));
    const select = screen.getByLabelText("Client");
    expect(within(select).getByRole("option", { name: "Jane Doe" })).toBeInTheDocument();
    expect(within(select).getByRole("option", { name: "Acme Builders" })).toBeInTheDocument();
  });
});

describe("creating a job", () => {
  async function fillForm(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: "Add a job" }));
    await user.selectOptions(screen.getByLabelText("Client"), "c2");
    await user.type(screen.getByLabelText("Job title"), "Bathroom tile");
    await user.type(screen.getByLabelText("Amount"), "450.25");
    await user.type(screen.getByLabelText(/Description/), "Replace floor tile");
  }

  it("saves the job for the signed-in user, clears the form, and reloads", async () => {
    const user = await renderDashboard();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Add job" }));

    await waitFor(() =>
      expect(spies.insert).toHaveBeenCalledWith([
        {
          user_id: "user-1",
          client_id: "c2",
          title: "Bathroom tile",
          description: "Replace floor tile",
          status: "pending",
          amount: 450.25,
          billed: false,
          paid: false,
        },
      ]),
    );
    await waitFor(() => expect(screen.getByLabelText("Job title")).toHaveValue(""));
    expect(screen.getByLabelText("Amount")).toHaveValue(null);
    expect(screen.getByLabelText(/Description/)).toHaveValue("");
    // The client choice is kept so several jobs can be added for one client.
    expect(screen.getByLabelText("Client")).toHaveValue("c2");
    await waitFor(() =>
      expect(spies.select.mock.calls.filter(([table]) => table === "jobs")).toHaveLength(2),
    );
  });

  it("does not assign a user id when no one is signed in", async () => {
    db.user = null;
    const user = await renderDashboard();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Add job" }));

    await waitFor(() => expect(spies.insert).toHaveBeenCalled());
    expect(spies.insert.mock.calls[0][0][0].user_id).toBeUndefined();
  });

  it("shows an inline error and keeps the form filled when saving fails", async () => {
    db.insert = { error: { message: "violates check constraint" } };
    const user = await renderDashboard();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Add job" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn’t add this job. Please check the details and try again.",
    );
    expect(screen.getByLabelText("Job title")).toHaveValue("Bathroom tile");
  });
});

describe("marking a job paid", () => {
  it("asks for confirmation and focuses No first", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Mark Kitchen remodel as paid" }));

    const dialog = screen.getByRole("alertdialog", { name: "Confirm payment status" });
    expect(within(dialog).getByText("Kitchen remodel")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "No" })).toHaveFocus();
    expect(spies.update).not.toHaveBeenCalled();
  });

  it("marks the job paid and done after Yes", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Mark Kitchen remodel as paid" }));
    await user.click(screen.getByRole("button", { name: "Yes" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(spies.update).toHaveBeenCalledWith({ paid: true, status: "done" });
    expect(spies.updateEq).toHaveBeenCalledWith("id", "j1");
    expect(
      await screen.findByRole("button", { name: "Mark Kitchen remodel as unpaid" }),
    ).toBeInTheDocument();
    expect(stat("Total paid revenue")).toBe("$3,300.49");
    expect(stat("Jobs in progress")).toBe("0");
  });

  it("closes without saving after No and returns focus to the job's button", async () => {
    const user = await renderDashboard();
    const trigger = screen.getByRole("button", { name: "Mark Kitchen remodel as paid" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "No" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(spies.update).not.toHaveBeenCalled();
    expect(trigger).toHaveFocus();
  });

  it("closes without saving on Escape", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Mark Kitchen remodel as paid" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(spies.update).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus inside the dialog", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Mark Kitchen remodel as paid" }));
    const no = screen.getByRole("button", { name: "No" });
    const yes = screen.getByRole("button", { name: "Yes" });

    fireEvent.keyDown(no, { key: "Tab", shiftKey: true });
    expect(yes).toHaveFocus();
    fireEvent.keyDown(yes, { key: "Tab" });
    expect(no).toHaveFocus();
    fireEvent.keyDown(no, { key: "Enter" });
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("marks a paid job unpaid without asking", async () => {
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Mark Fence install as unpaid" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(spies.update).toHaveBeenCalledWith({ paid: false, status: "pending" });
    expect(spies.updateEq).toHaveBeenCalledWith("id", "j3");
    await waitFor(() =>
      expect(within(jobRow("Fence install")).getByText("In progress")).toBeInTheDocument(),
    );
    expect(stat("Total paid revenue")).toBe("$49.99");
  });

  it("shows an error and leaves the job unchanged when saving fails", async () => {
    db.update = { error: { message: "network error" } };
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Mark Kitchen remodel as paid" }));
    await user.click(screen.getByRole("button", { name: "Yes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn’t update the payment status. Please try again.",
    );
    expect(screen.getByRole("button", { name: "Mark Kitchen remodel as paid" })).toBeEnabled();
    expect(within(jobRow("Kitchen remodel")).getByText("In progress")).toBeInTheDocument();
  });

  it("clears the error on the next payment change", async () => {
    db.update = { error: { message: "network error" } };
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Mark Fence install as unpaid" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mark Kitchen remodel as paid" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("plays the payment animation and disables every payment button until it finishes", async () => {
    setReducedMotion(false);
    const user = await renderDashboard();
    await user.click(screen.getByRole("button", { name: "Mark Kitchen remodel as paid" }));
    await user.click(screen.getByRole("button", { name: "Yes" }));

    const row = jobRow("Kitchen remodel");
    expect(row.querySelector(".payment-dollar-animation")).not.toBeNull();
    for (const button of screen.getAllByRole("button", { name: /^Mark .* as (un)?paid$/ })) {
      expect(button).toBeDisabled();
    }

    await waitFor(
      () => expect(screen.getByRole("button", { name: "Mark Kitchen remodel as unpaid" })).toBeEnabled(),
      { timeout: 2000 },
    );
    expect(row.querySelector(".payment-dollar-animation")).toBeNull();
  });
});

describe("settings", () => {
  it.each([
    ["#profile", "Your profile"],
    ["#account", "Account settings"],
    ["#theme", "Theme"],
  ])("opens straight to the section in the URL hash %s", async (hash, heading) => {
    window.history.replaceState(null, "", `/dashboard${hash}`);
    await renderDashboard();
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    expect(within(sidebar()).getByRole("button", { name: "Settings" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("ignores an unknown hash and shows the overview", async () => {
    window.history.replaceState(null, "", "/dashboard#billing");
    await renderDashboard();
    expect(screen.getByRole("heading", { level: 1, name: "Good work starts here." })).toBeInTheDocument();
  });

  it("returns to the overview when the dashboard hash changes from a settings section", async () => {
    window.history.replaceState(null, "", "/dashboard#theme");
    await renderDashboard();
    expect(screen.getByRole("heading", { level: 1, name: "Theme" })).toBeInTheDocument();

    window.history.replaceState(null, "", "/dashboard#overview");
    fireEvent(window, new HashChangeEvent("hashchange"));

    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: "Good work starts here." })).toBeInTheDocument(),
    );
    expect(within(sidebar()).getByRole("button", { name: "Settings" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("keeps the Clients disclosure arrow visible and lists client dashboards", async () => {
    const user = await renderDashboard();
    const clientsButton = within(sidebar()).getByRole("button", { name: "Clients" });
    expect(clientsButton).toHaveAttribute("aria-expanded", "false");
    expect(clientsButton.querySelector("svg.lucide-chevron-down")).toBeInTheDocument();

    await user.click(clientsButton);
    expect(clientsButton).toHaveAttribute("aria-expanded", "true");
    const clientList = within(sidebar()).getByRole("group", { name: "Client list" });
    expect(within(clientList).getAllByRole("link").map((client) => client.textContent)).toEqual([
      "Acme Builders",
      "Jane Doe",
    ]);
    expect(within(clientList).getByRole("link", { name: "Jane Doe" })).toHaveAttribute(
      "href",
      "/contacts?clientId=c1",
    );
    expect(within(clientList).getByRole("link", { name: "Acme Builders" })).toHaveAttribute(
      "href",
      "/contacts?clientId=c2",
    );
    const allClientsLink = within(sidebar()).getByRole("link", { name: "All clients" });
    expect(allClientsLink).toHaveAttribute(
      "href",
      "/contacts",
    );
    expect(allClientsLink.closest('[aria-label="Client list"]')).toBeNull();
  });

  it("opens the profile from the sidebar and switches between sections", async () => {
    const user = await renderDashboard();
    const settings = within(sidebar()).getByRole("button", { name: "Settings" });
    expect(settings).toHaveAttribute("aria-expanded", "false");

    await user.click(settings);
    expect(settings).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { level: 1, name: "Your profile" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#profile");
    expect(within(sidebar()).getByRole("button", { name: "Profile" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await user.click(within(sidebar()).getByRole("button", { name: "Account settings" }));
    expect(screen.getByRole("heading", { level: 1, name: "Account settings" })).toBeInTheDocument();
    expect(screen.getByText("Manage your CraftDesk workspace")).toBeInTheDocument();
    expect(window.location.hash).toBe("#account");

    await user.click(settings);
    expect(settings).toHaveAttribute("aria-expanded", "false");
    expect(within(sidebar()).queryByRole("button", { name: "Profile" })).not.toBeInTheDocument();
    // Collapsing the menu keeps the current section open.
    expect(screen.getByRole("heading", { level: 1, name: "Account settings" })).toBeInTheDocument();
  });

  it("opens settings from the mobile header and switches sections with the mobile tabs", async () => {
    const user = await renderDashboard();
    const header = screen.getByRole("banner");
    await user.click(within(header).getByRole("button", { name: "Settings" }));

    const tabs = screen.getByRole("navigation", { name: "Settings sections" });
    expect(within(tabs).getByRole("button", { name: "Profile" })).toHaveAttribute("aria-current", "page");

    await user.click(within(tabs).getByRole("button", { name: "Theme" }));
    expect(screen.getByRole("heading", { level: 1, name: "Theme" })).toBeInTheDocument();
    expect(within(tabs).getByRole("button", { name: "Theme" })).toHaveAttribute("aria-current", "page");
    expect(window.location.hash).toBe("#theme");
  });

  describe("profile", () => {
    const openProfile = () => window.history.replaceState(null, "", "/dashboard#profile");

    it.each([
      ["full_name", { full_name: "Jane Doe", name: "Janie" }, "Jane Doe"],
      ["name", { name: "Janie" }, "Janie"],
      ["the email address", {}, "jane"],
    ])("shows the user's name from %s", async (_source, metadata, expected) => {
      db.user = { id: "u1", email: "jane@example.com", user_metadata: metadata };
      openProfile();
      await renderDashboard();
      expect(await screen.findByText(expected)).toBeInTheDocument();
      expect(screen.getByText("jane@example.com")).toBeInTheDocument();
    });

    it("shows placeholders when the user has no email", async () => {
      db.user = { id: "u1" };
      openProfile();
      await renderDashboard();
      expect(screen.getAllByText("Your profile").length).toBeGreaterThan(0);
      expect(screen.getByText("—")).toBeInTheDocument();
    });

    it("shows placeholders when no one is signed in", async () => {
      db.user = null;
      openProfile();
      await renderDashboard();
      expect(screen.getByText("—")).toBeInTheDocument();
    });
  });

  describe("account preferences", () => {
    const key = "craftdesk-account-preferences";
    const openAccount = () => window.history.replaceState(null, "", "/dashboard#account");
    const openAccountTab = async (tab: string) => {
      openAccount();
      const user = await renderDashboard();
      const tabs = screen.getByRole("navigation", { name: "Account settings sections" });
      await user.click(within(tabs).getByRole("button", { name: tab }));
      return user;
    };

    it("turns email notifications and categories on by default", async () => {
      await openAccountTab("Email");
      expect(screen.getByRole("checkbox", { name: /Email notifications/ })).toBeChecked();
      expect(screen.getByRole("checkbox", { name: /Jobs and payments/ })).toBeChecked();
    });

    it("loads saved preferences from this browser", async () => {
      window.localStorage.setItem(key, JSON.stringify({ emailUpdates: false, jobReminders: true }));
      await openAccountTab("Email");
      expect(screen.getByRole("checkbox", { name: /Email notifications/ })).not.toBeChecked();
      expect(screen.getByRole("checkbox", { name: /Jobs and payments/ })).toBeChecked();
    });

    it("ignores saved values that aren't true or false", async () => {
      window.localStorage.setItem(key, JSON.stringify({ emailUpdates: "no" }));
      await openAccountTab("Email");
      expect(screen.getByRole("checkbox", { name: /Email notifications/ })).toBeChecked();
    });

    it("discards saved preferences that aren't valid JSON", async () => {
      window.localStorage.setItem(key, "{not json");
      await openAccountTab("Email");
      expect(window.localStorage.getItem(key)).toBeNull();
      expect(screen.getByRole("checkbox", { name: /Email notifications/ })).toBeChecked();
    });

    it("saves each change to this browser", async () => {
      const user = await openAccountTab("Email");

      await user.click(screen.getByRole("checkbox", { name: /Jobs and payments/ }));
      expect(JSON.parse(window.localStorage.getItem(key)!)).toMatchObject({ jobsPayments: false });

      await user.click(screen.getByRole("checkbox", { name: /Email notifications/ }));
      expect(JSON.parse(window.localStorage.getItem(key)!)).toMatchObject({
        emailNotifications: false,
        jobsPayments: false,
      });
      expect(screen.getByRole("checkbox", { name: /Email notifications/ })).not.toBeChecked();
    });

    it("links to the password reset flow", async () => {
      await openAccountTab("Security");
      expect(screen.getByRole("link", { name: "Change password" })).toHaveAttribute(
        "href",
        "/auth/forgot-password",
      );
    });
  });

  describe("theme", () => {
    const openTheme = () => window.history.replaceState(null, "", "/dashboard#theme");
    const shell = () => document.querySelector(".dashboard-shell")!;

    it("starts in light mode", async () => {
      openTheme();
      await renderDashboard();
      expect(screen.getByRole("button", { name: /Light/ })).toHaveAttribute("aria-pressed", "true");
      expect(shell()).not.toHaveClass("theme-dark");
    });

    it("switches to dark mode and saves the choice", async () => {
      openTheme();
      const user = await renderDashboard();
      await user.click(screen.getByRole("button", { name: /Dark/ }));

      expect(screen.getByRole("button", { name: /Dark/ })).toHaveAttribute("aria-pressed", "true");
      expect(shell()).toHaveClass("theme-dark");
      expect(window.localStorage.getItem("craftdesk-theme")).toBe("dark");
    });

    it("loads the saved theme", async () => {
      window.localStorage.setItem("craftdesk-theme", "dark");
      openTheme();
      await renderDashboard();
      expect(shell()).toHaveClass("theme-dark");
    });

    it("follows theme changes made in another tab", async () => {
      openTheme();
      await renderDashboard();

      window.localStorage.setItem("craftdesk-theme", "dark");
      fireEvent(window, new StorageEvent("storage", { key: "craftdesk-theme" }));
      await waitFor(() => expect(shell()).toHaveClass("theme-dark"));

      window.localStorage.removeItem("craftdesk-theme");
      fireEvent(window, new StorageEvent("storage", { key: "craftdesk-theme" }));
      await waitFor(() => expect(shell()).not.toHaveClass("theme-dark"));
    });
  });
});
