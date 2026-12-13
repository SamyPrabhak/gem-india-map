import { createServerFn } from "@tanstack/react-start";
import { setResponseStatus, updateSession, useSession, clearSession } from "@tanstack/react-start/server";
import { z } from "zod";
import type { Issue } from "@/content/issues";

type ReaderSession = { reader: true };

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
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

export const unlockMagazine = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ password: z.string().min(1).max(200) }).parse(input))
  .handler(async ({ data }): Promise<{ unlocked: false } | { unlocked: true; issue: Issue }> => {
    const expected = process.env["MAGAZINE_PASSWORD"];
    if (!expected || data.password !== expected) {
      setResponseStatus(401);
      return { unlocked: false };
    }
    await updateSession<ReaderSession>(sessionConfig(), { reader: true });
    const { firstIssue } = await import("@/content/issues/issue-1");
    return { unlocked: true, issue: firstIssue };
  });

export const getMagazineIssue = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ unlocked: false } | { unlocked: true; issue: Issue }> => {
    const session = await useSession<ReaderSession>(sessionConfig());
    if (session.data.reader !== true) return { unlocked: false };
    const { firstIssue } = await import("@/content/issues/issue-1");
    return { unlocked: true, issue: firstIssue };
  },
);

export const lockMagazine = createServerFn({ method: "POST" }).handler(async () => {
  await clearSession(sessionConfig());
  return { locked: true };
});
