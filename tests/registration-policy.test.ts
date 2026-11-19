import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import type { PrismaClient } from "../generated/prisma/client";
import { proxy } from "../proxy";
import { isMentorRegistrationEnabled } from "../lib/release";
import { createAuthService, RegistrationClosedError } from "../lib/auth/service";

async function withFlags(
  mentor: string | undefined,
  founder: string | undefined,
  run: () => unknown,
) {
  const previous = [
    process.env.MENTOR_REGISTRATION_ENABLED,
    process.env.FOUNDER_REGISTRATION_ENABLED,
  ];
  if (mentor === undefined) delete process.env.MENTOR_REGISTRATION_ENABLED;
  else process.env.MENTOR_REGISTRATION_ENABLED = mentor;
  if (founder === undefined) delete process.env.FOUNDER_REGISTRATION_ENABLED;
  else process.env.FOUNDER_REGISTRATION_ENABLED = founder;
  try {
    await run();
  } finally {
    for (const [key, value] of [
      ["MENTOR_REGISTRATION_ENABLED", previous[0]],
      ["FOUNDER_REGISTRATION_ENABLED", previous[1]],
    ] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("mentor public registration fails closed unless explicitly enabled", async () => {
  assert.equal(isMentorRegistrationEnabled("true"), true);
  for (const value of ["false", "", "TRUE", "1"])
    assert.equal(isMentorRegistrationEnabled(value), false);
  await withFlags(undefined, undefined, () => assert.equal(isMentorRegistrationEnabled(), false));
});

test("closed signup POSTs return 403 in both locales and without a locale", async () => {
  await withFlags("false", "false", async () => {
    for (const prefix of ["", "/fr", "/en"])
      for (const role of ["mentor", "porteur"]) {
        const response = proxy(
          new NextRequest("http://localhost" + prefix + "/inscription/" + role, { method: "POST" }),
        );
        assert.equal(response.status, 403);
        assert.equal((await response.json()).code, "REGISTRATION_CLOSED");
        assert.equal(response.headers.get("cache-control"), "private, no-store");
        assert.equal(response.headers.get("set-cookie"), null);
      }
  });
});

test("opening one role never opens the other role, and login POSTs stay available", async () => {
  for (const mentor of ["true", "false"])
    for (const founder of ["true", "false"]) {
      await withFlags(mentor, founder, () => {
        assert.equal(
          proxy(new NextRequest("http://localhost/fr/inscription/mentor", { method: "POST" }))
            .status,
          mentor === "true" ? 200 : 403,
        );
        assert.equal(
          proxy(new NextRequest("http://localhost/en/inscription/porteur", { method: "POST" }))
            .status,
          founder === "true" ? 200 : 403,
        );
        assert.equal(
          proxy(new NextRequest("http://localhost/fr/connexion", { method: "POST" })).status,
          200,
        );
      });
    }
});

test("direct auth service signup is rejected before validation, database or photo access", async () => {
  const database = new Proxy(
    {},
    {
      get() {
        throw Error("Database must not be accessed");
      },
    },
  ) as PrismaClient;
  await withFlags(undefined, undefined, async () => {
    const service = createAuthService(database);
    for (const role of ["MENTOR", "FOUNDER"]) {
      await assert.rejects(
        service.register({
          role,
          email: null,
          password: null,
          passwordConfirmation: null,
          firstName: null,
          lastName: null,
          privacyAcknowledged: false,
        }),
        (error: unknown) => {
          assert(error instanceof RegistrationClosedError);
          assert.equal(error.status, 403);
          assert.equal(error.code, "REGISTRATION_CLOSED");
          return true;
        },
      );
    }
  });
});
