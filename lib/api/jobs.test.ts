import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockQuery } from "@/test/supabase-query-mock";
import { createJob, deleteJob, getJob, listJobs, updateJob } from "./jobs";

const { from } = vi.hoisted(() => ({ from: vi.fn() }));

vi.mock("../supabase/client", () => ({
  createClient: () => ({ from }),
}));

const job = {
  id: "j1",
  user_id: "u1",
  client_id: "c1",
  title: "Fix sink",
  description: "",
  status: "pending",
  amount: 150,
  billed: false,
  paid: false,
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-11-01T00:00:00Z",
};

const dbError = { message: "violates check constraint", code: "23514" };

beforeEach(() => {
  from.mockReset();
});

describe("listJobs", () => {
  it("returns jobs newest first", async () => {
    const query = mockQuery({ data: [job], error: null });
    from.mockReturnValue(query);

    await expect(listJobs()).resolves.toEqual([job]);
    expect(from).toHaveBeenCalledWith("jobs");
    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.order).toHaveBeenCalledWith("created_at", { ascending: false });
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(listJobs()).rejects.toBe(dbError);
  });
});

describe("getJob", () => {
  it("returns the job with the given id", async () => {
    const query = mockQuery({ data: job, error: null });
    from.mockReturnValue(query);

    await expect(getJob("j1")).resolves.toEqual(job);
    expect(query.eq).toHaveBeenCalledWith("id", "j1");
    expect(query.maybeSingle).toHaveBeenCalled();
  });

  it("returns null when no job matches", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: null }));
    await expect(getJob("missing")).resolves.toBeNull();
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(getJob("j1")).rejects.toBe(dbError);
  });
});

describe("createJob", () => {
  const input = { client_id: "c1", title: "Fix sink", amount: 150 };

  it("inserts the job and returns the new row", async () => {
    const query = mockQuery({ data: job, error: null });
    from.mockReturnValue(query);

    await expect(createJob(input)).resolves.toEqual(job);
    expect(query.insert).toHaveBeenCalledWith(input);
    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.single).toHaveBeenCalled();
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(createJob(input)).rejects.toBe(dbError);
  });
});

describe("updateJob", () => {
  it("updates only the given job and returns the updated row", async () => {
    const updated = { ...job, status: "done", billed: true };
    const query = mockQuery({ data: updated, error: null });
    from.mockReturnValue(query);

    await expect(updateJob("j1", { status: "done", billed: true })).resolves.toEqual(updated);
    expect(query.update).toHaveBeenCalledWith({ status: "done", billed: true });
    expect(query.eq).toHaveBeenCalledWith("id", "j1");
    expect(query.single).toHaveBeenCalled();
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(updateJob("j1", { paid: true })).rejects.toBe(dbError);
  });
});

describe("deleteJob", () => {
  it("deletes only the given job", async () => {
    const query = mockQuery({ data: null, error: null });
    from.mockReturnValue(query);

    await expect(deleteJob("j1")).resolves.toBeUndefined();
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith("id", "j1");
  });

  it("throws the Supabase error", async () => {
    from.mockReturnValue(mockQuery({ data: null, error: dbError }));
    await expect(deleteJob("j1")).rejects.toBe(dbError);
  });
});
