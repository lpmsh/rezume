import { beforeEach, expect, mock, test } from "bun:test";
import { NextRequest } from "next/server";

const findFirst = mock();
const getSession = mock();
const trackView = mock();

mock.module("@/lib/prisma", () => ({ prisma: { resume: { findFirst } } }));
mock.module("@/lib/auth", () => ({ auth: { api: { getSession } } }));
mock.module("@/lib/view-counter", () => ({ trackView }));

const { POST } = await import("./route");

function send(body: string, headers: Record<string, string> = {}) {
  return POST(
    new NextRequest("https://www.rezume.so/api/views", {
      method: "POST",
      body,
      headers: {
        host: "www.rezume.so",
        "x-forwarded-for": "203.0.113.7, 10.0.0.1",
        "user-agent": "Test Browser",
        "sec-fetch-site": "same-origin",
        ...headers,
      },
    })
  );
}

beforeEach(() => {
  findFirst.mockReset().mockResolvedValue({ id: "resume-1", userId: "owner-1" });
  getSession.mockReset().mockResolvedValue(null);
  trackView.mockReset().mockResolvedValue(undefined);
});

test("takes only slug and referrer from the client", async () => {
  getSession.mockResolvedValue({ user: { id: "viewer-1" } });
  const response = await send(
    JSON.stringify({
      slug: "liam",
      referrer: "https://www.linkedin.com/",
      resumeId: "other",
      ip: "1.1.1.1",
      userAgent: "Fake",
      host: "fake.example",
    })
  );

  expect(response.status).toBe(204);
  expect(trackView.mock.calls).toEqual([
    [
      {
        resumeId: "resume-1",
        ownerId: "owner-1",
        viewerUserId: "viewer-1",
        ip: "203.0.113.7",
        userAgent: "Test Browser",
        referrer: "https://www.linkedin.com/",
        host: "www.rezume.so",
      },
    ],
  ]);
});

test("only looks up public primary resumes, and ignores anything else", async () => {
  findFirst.mockResolvedValue(null);
  const response = await send(JSON.stringify({ slug: "private" }));

  expect(response.status).toBe(204);
  expect(findFirst.mock.calls[0][0].where).toEqual({
    slug: "private",
    namedSlug: null,
    isPublic: true,
    isPrimary: true,
  });
  expect(trackView).not.toHaveBeenCalled();
});

test("ignores cross-site requests and malformed bodies", async () => {
  const valid = JSON.stringify({ slug: "liam" });
  await send(valid, { "sec-fetch-site": "cross-site" });
  await send("not json");
  await send("null");
  await send(JSON.stringify({ slug: { contains: "a" } }));

  expect(findFirst).not.toHaveBeenCalled();
  expect(trackView).not.toHaveBeenCalled();
});
