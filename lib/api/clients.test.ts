import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockQuery } from "@/test/supabase-query-mock";
import {
  createClientRecord,
  deleteClient,
  getClient,
  listClients,
  updateClient,
} from "./clients";

const { from } = vi.hoisted(() => ({ from: vi.fn() }));

vi.mock("../supabase/client", () => ({
  createClient: () => ({ from }),
}));

const client = {
  id: "c1",
  user_id: "u1",
  name: "Jane Doe",
  email: "jane@example.com",
  phone: "(208) 555-0123",
  address: "123 Main St",
  notes: null,
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-11-01T00:00:00Z",
};

const dbError = { message: "permission denied", code: "42501" };

beforeEach(() => {
  from.mockReset();
});

describe("listClients", () => {
  it("returns clients newest first", async () => {
    const query = mockQuery({ data: [client], error: null });
    from.mockReturnValue(query);

    await expect(listClients()).resolves.toEqual([client]);
    expect(from).toHaveBeenCalledWith("clients");
    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.order).toHaveBeenCalledWith("created_at", { ascending: false });
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(listClients()).rejects.toBe(dbError);
  });
});

describe("getClient", () => {
  it("returns the client with the given id", async () => {
    const query = mockQuery({ data: client, error: null });
    from.mockReturnValue(query);

    await expect(getClient("c1")).resolves.toEqual(client);
    expect(query.eq).toHaveBeenCalledWith("id", "c1");
    expect(query.maybeSingle).toHaveBeenCalled();
  });

  it("returns null when no client matches", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: null }));
    await expect(getClient("missing")).resolves.toBeNull();
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(getClient("c1")).rejects.toBe(dbError);
  });
});

describe("createClientRecord", () => {
  const input = { name: "Jane Doe", phone: "(208) 555-0123", address: "123 Main St" };

  it("inserts the client and returns the new row", async () => {
    const query = mockQuery({ data: client, error: null });
    from.mockReturnValue(query);

    await expect(createClientRecord(input)).resolves.toEqual(client);
    expect(query.insert).toHaveBeenCalledWith(input);
    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.single).toHaveBeenCalled();
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(createClientRecord(input)).rejects.toBe(dbError);
  });
});

describe("updateClient", () => {
  it("updates only the given client and returns the updated row", async () => {
    const updated = { ...client, notes: "Call after 5pm" };
    const query = mockQuery({ data: updated, error: null });
    from.mockReturnValue(query);

    await expect(updateClient("c1", { notes: "Call after 5pm" })).resolves.toEqual(updated);
    expect(query.update).toHaveBeenCalledWith({ notes: "Call after 5pm" });
    expect(query.eq).toHaveBeenCalledWith("id", "c1");
    expect(query.single).toHaveBeenCalled();
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(updateClient("c1", { name: "New" })).rejects.toBe(dbError);
  });
});

describe("deleteClient", () => {
  it("deletes only the given client", async () => {
    const query = mockQuery({ data: null, error: null });
    from.mockReturnValue(query);

    await expect(deleteClient("c1")).resolves.toBeUndefined();
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith("id", "c1");
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(deleteClient("c1")).rejects.toBe(dbError);
  });
});
