import assert from "node:assert/strict";
import test from "node:test";
import { buildPublicDocumentUrl, getPublicAppOrigin, isLocalhostOrigin } from "../src/lib/url";

function withEnv(vars: Record<string, string | undefined>, fn: () => void) {
  const prev: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(vars)) {
    prev[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    fn();
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("getPublicAppOrigin prefers APP_URL and strips trailing slashes", () => {
  withEnv({ NODE_ENV: "production", APP_URL: "https://royaltreats.info///", NEXT_PUBLIC_APP_URL: "https://other.example.com" }, () => {
    assert.equal(getPublicAppOrigin(), "https://royaltreats.info");
    assert.equal(buildPublicDocumentUrl("quotation", "abc_123"), "https://royaltreats.info/quotation/abc_123");
    assert.equal(buildPublicDocumentUrl("invoice", "inv_456"), "https://royaltreats.info/invoice/inv_456");
    assert.equal(buildPublicDocumentUrl("receipt", "rec_789"), "https://royaltreats.info/receipt/rec_789");
  });
});

test("getPublicAppOrigin falls back to NEXT_PUBLIC_APP_URL when APP_URL is unset", () => {
  withEnv({ NODE_ENV: "production", APP_URL: undefined, NEXT_PUBLIC_APP_URL: "https://royaltreats.info/" }, () => {
    assert.equal(getPublicAppOrigin(), "https://royaltreats.info");
  });
});

test("getPublicAppOrigin uses trusted reverse-proxy headers when env vars are unset in production", () => {
  withEnv({ NODE_ENV: "production", APP_URL: undefined, NEXT_PUBLIC_APP_URL: undefined }, () => {
    const req = new Request("http://127.0.0.1:3000/api/quotations", {
      headers: { "x-forwarded-proto": "https", "x-forwarded-host": "royaltreats.info" },
    });
    assert.equal(getPublicAppOrigin(req), "https://royaltreats.info");
  });
});

test("getPublicAppOrigin rejects localhost and 127.0.0.1 in production", () => {
  withEnv({ NODE_ENV: "production", APP_URL: "http://localhost:3000", NEXT_PUBLIC_APP_URL: undefined }, () => {
    assert.throws(() => getPublicAppOrigin(), /localhost/i);
  });
  withEnv({ NODE_ENV: "production", APP_URL: "http://127.0.0.1:3000", NEXT_PUBLIC_APP_URL: undefined }, () => {
    assert.throws(() => getPublicAppOrigin(), /localhost/i);
  });
  withEnv({ NODE_ENV: "production", APP_URL: undefined, NEXT_PUBLIC_APP_URL: undefined }, () => {
    const req = new Request("http://localhost:3000/api/quotations");
    assert.throws(() => getPublicAppOrigin(req), /not configured/i);
  });
});

test("getPublicAppOrigin allows localhost fallback in development", () => {
  withEnv({ NODE_ENV: "development", APP_URL: undefined, NEXT_PUBLIC_APP_URL: undefined }, () => {
    const req = new Request("http://localhost:3000/api/quotations");
    assert.equal(getPublicAppOrigin(req), "http://localhost:3000");
    assert.equal(isLocalhostOrigin("http://localhost:3000"), true);
    assert.equal(isLocalhostOrigin("https://royaltreats.info"), false);
  });
});
