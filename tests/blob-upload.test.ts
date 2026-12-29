import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const dbQuery = vi.fn();

vi.mock("@/lib/auth", () => ({ getCurrentUser: () => getUser() }));
vi.mock("@/lib/db", () => ({ newId: () => "file-1", query: (...args: unknown[]) => dbQuery(...args) }));
vi.mock("@vercel/blob/client", () => ({
  handleUpload: async ({ body, onBeforeGenerateToken }: {
    body: { type: string; payload: { pathname: string } };
    onBeforeGenerateToken: (pathname: string) => Promise<unknown>;
  }) => {
    if (body.type !== "blob.generate-client-token") return { type: body.type, response: "ok" };
    const token = await onBeforeGenerateToken(body.payload.pathname);
    return { type: body.type, clientToken: "test-token", options: token };
  },
}));

const { POST } = await import("../src/app/api/uploads/blob/route");
const { storeBlobFile, manuscriptPathAllowed } = await import("../src/lib/uploads");

const AUTHOR = { id: "user-a", email: "a@bookverse.app", name: "Author A", roles: ["author"] };
const OTHER = "user-b";

function tokenRequest(pathname: string) {
  return new Request("http://localhost:3000/api/uploads/blob", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      type: "blob.generate-client-token",
      payload: { pathname, clientPayload: null, multipart: true },
    }),
  });
}

function completedRequest() {
  return new Request("http://localhost:3000/api/uploads/blob", {
    method: "POST",
    headers: { "content-type": "application/json", "x-vercel-signature": "signed" },
    body: JSON.stringify({
      type: "blob.upload-completed",
      payload: { blob: { pathname: `manuscripts/${AUTHOR.id}/book.epub` }, tokenPayload: "{}" },
    }),
  });
}

beforeEach(() => {
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test";
  getUser.mockReset();
  dbQuery.mockReset();
});

describe("blob manuscript upload token route", () => {
  it("refuses an anonymous request", async () => {
    getUser.mockResolvedValue(null);
    const res = await POST(tokenRequest(`manuscripts/${AUTHOR.id}/book.epub`));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toMatch(/sign in/i);
  });

  it("refuses another user's manuscript folder", async () => {
    getUser.mockResolvedValue(AUTHOR);
    const res = await POST(tokenRequest(`manuscripts/${OTHER}/stolen.epub`));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/your own manuscript folder/i);
  });

  it("refuses a traversal path that only starts with the folder", async () => {
    getUser.mockResolvedValue(AUTHOR);
    const res = await POST(tokenRequest(`manuscripts/${AUTHOR.id}/../${OTHER}/stolen.epub`));
    expect(res.status).toBe(400);
  });

  it("refuses a non-document in the right folder", async () => {
    getUser.mockResolvedValue(AUTHOR);
    const res = await POST(tokenRequest(`manuscripts/${AUTHOR.id}/payload.html`));
    expect(res.status).toBe(400);
  });

  it("issues a private token for the user's own manuscript", async () => {
    getUser.mockResolvedValue(AUTHOR);
    const res = await POST(tokenRequest(`manuscripts/${AUTHOR.id}/book.epub`));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.options.access).toBe("private");
    expect(body.options.maximumSizeInBytes).toBe(25 * 1024 * 1024);
    expect(JSON.parse(body.options.tokenPayload)).toEqual({ userId: AUTHOR.id });
  });

  it("answers Vercel's completion callback without a session", async () => {
    getUser.mockResolvedValue(null);
    const res = await POST(completedRequest());
    expect(res.status).toBe(200);
    expect((await res.json()).response).toBe("ok");
  });

  it("stays off when the Blob token is missing", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    getUser.mockResolvedValue(AUTHOR);
    const res = await POST(tokenRequest(`manuscripts/${AUTHOR.id}/book.epub`));
    expect(res.status).toBe(503);
  });
});

describe("path and size checks", () => {
  it("accepts only one document directly inside the owner's folder", () => {
    expect(manuscriptPathAllowed(AUTHOR.id, `manuscripts/${AUTHOR.id}/book.pdf`)).toBe(true);
    expect(manuscriptPathAllowed(AUTHOR.id, `manuscripts/${AUTHOR.id}/nested/book.pdf`)).toBe(false);
    expect(manuscriptPathAllowed(AUTHOR.id, `manuscripts/${OTHER}/book.pdf`)).toBe(false);
    expect(manuscriptPathAllowed(AUTHOR.id, `manuscripts/${AUTHOR.id}/book.exe`)).toBe(false);
    expect(manuscriptPathAllowed(AUTHOR.id, "manuscripts//book.pdf")).toBe(false);
  });

  it("refuses to record a file claimed under another owner", async () => {
    await expect(
      storeBlobFile({ ownerId: AUTHOR.id, pathname: `manuscripts/${OTHER}/stolen.pdf`, name: "stolen.pdf", size: 1000 }),
    ).rejects.toThrow(/belong to your account/i);
    expect(dbQuery).not.toHaveBeenCalled();
  });

  it("refuses a claimed size above the 25 MB limit instead of clamping it", async () => {
    await expect(
      storeBlobFile({
        ownerId: AUTHOR.id,
        pathname: `manuscripts/${AUTHOR.id}/big.pdf`,
        name: "big.pdf",
        size: 40 * 1024 * 1024,
      }),
    ).rejects.toMatchObject({ status: 413 });
    expect(dbQuery).not.toHaveBeenCalled();
  });
});
