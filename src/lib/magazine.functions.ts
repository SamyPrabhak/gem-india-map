import { createHash, timingSafeEqual } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { clearSession, setResponseHeader, setResponseStatus, updateSession, useSession } from "@tanstack/react-start/server";
import { z } from "zod";
import type { Issue } from "@/content/issues";

type ReaderSession = { reader?: true };

function sessionConfig() {
  const password = process.env["MAGAZINE_SESSION_SECRET"];
  if (!password) throw new Error("Magazine access is temporarily unavailable");
  return {
    password,
    name: "joi_magazine_reader",
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "none" as const,
      path: "/",
    },
  };
}

function passwordMatches(input: string, expected: string) {
  const supplied = createHash("sha256").update(input, "utf8").digest();
  const stored = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(supplied, stored);
}

function preventCaching() {
  setResponseHeader("Cache-Control", "private, no-store");
}

export const unlockMagazine = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ password: z.string().min(1).max(200) }).parse(input))
  .handler(async ({ data }): Promise<{ unlocked: false } | { unlocked: true; issue: Issue }> => {
    preventCaching();
    const expected = process.env["MAGAZINE_PASSWORD"];
    if (!expected) throw new Error("Magazine access is temporarily unavailable");
    if (!passwordMatches(data.password, expected)) {
      setResponseStatus(401);
      return { unlocked: false };
    }
    await updateSession<ReaderSession>(sessionConfig(), { reader: true });
    const { firstIssue } = await import("@/content/issues/issue-1");
    return { unlocked: true, issue: firstIssue };
  });

export const getMagazineIssue = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ unlocked: false } | { unlocked: true; issue: Issue }> => {
    preventCaching();
    const session = await useSession<ReaderSession>(sessionConfig());
    if (session.data.reader !== true) return { unlocked: false };
    const { firstIssue } = await import("@/content/issues/issue-1");
    return { unlocked: true, issue: firstIssue };
  },
);

export const lockMagazine = createServerFn({ method: "POST" }).handler(async () => {
  preventCaching();
  await clearSession(sessionConfig());
  return { locked: true };
});
