import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "pg";
import { normalizeDatabaseUrl } from "../databaseUrl";

test("legacy strict TLS aliases become explicit verify-full", () => {
  for (const mode of ["prefer", "require", "verify-ca"]) {
    for (const protocol of ["postgres", "postgresql"]) {
      const result = normalizeDatabaseUrl(`${protocol}://qa:qa@db.example.test/cms?sslmode=${mode}`);
      assert.equal(new URL(result).searchParams.get("sslmode"), "verify-full");
      const ssl = (new Client({ connectionString: result }) as any).connectionParameters.ssl;
      assert(ssl && typeof ssl === "object");
      assert.notEqual(ssl.rejectUnauthorized, false);
      assert.equal(ssl.checkServerIdentity, undefined);
    }
  }
});

test("local, explicit modes and opted-in libpq settings stay unchanged", () => {
  for (const value of [
    "postgresql://127.0.0.1:5432/local_qa",
    "postgresql://localhost/local_qa?application_name=qa",
    "postgresql://qa:qa@db.example.test/cms?sslmode=verify-full",
    "postgresql://qa:qa@db.example.test/cms?sslmode=disable",
    "postgresql://qa:qa@db.example.test/cms?sslmode=no-verify",
    "postgresql://qa:qa@db.example.test/cms?sslmode=require&uselibpqcompat=true",
    "socket:/tmp/qa-postgres?db=local_qa",
  ]) assert.equal(normalizeDatabaseUrl(value), value);
});

test("repeated settings follow pg's last-value semantics", () => {
  const base = "postgresql://qa:qa@db.example.test/cms?";
  for (const query of [
    "sslmode=require&sslmode=disable",
    "sslmode=require&sslmode=verify-full",
    "sslmode=require&uselibpqcompat=false&uselibpqcompat=true",
  ]) assert.equal(normalizeDatabaseUrl(base + query), base + query);
  for (const query of [
    "sslmode=disable&sslmode=require",
    "sslmode=require&uselibpqcompat=true&uselibpqcompat=false",
  ]) {
    const result = new URL(normalizeDatabaseUrl(base + query));
    assert.deepEqual(result.searchParams.getAll("sslmode"), ["verify-full"]);
  }
});

test("normalization preserves encoded credentials, endpoint and query options", () => {
  const original = new URL("postgresql://qa%40user:p%40ss%3Aword%2Fpart@db.example.test:5432/cms%20qa?sslmode=require&channel_binding=require&options=-c%20statement_timeout%3D1000&application_name=QA+editor&tag=one&tag=two");
  const result = new URL(normalizeDatabaseUrl(original.href));
  for (const key of ["protocol", "username", "password", "hostname", "port", "pathname"] as const) {
    assert.equal(result[key], original[key], key);
  }
  for (const key of ["channel_binding", "options", "application_name", "tag"]) {
    assert.deepEqual(result.searchParams.getAll(key), original.searchParams.getAll(key), key);
  }
  assert.equal(result.searchParams.get("sslmode"), "verify-full");
});

test("invalid connection URLs raise a fixed error without credentials or cause", () => {
  const invalid = "postgresql://qa:private-password@[broken/cms?sslmode=require";
  assert.throws(() => normalizeDatabaseUrl(invalid), (error: unknown) => {
    assert(error instanceof Error);
    assert.equal(error.message, "DATABASE_URL is not a valid connection URL.");
    assert.equal(error.message.includes("private-password"), false);
    assert.equal("cause" in error, false);
    assert.equal("input" in error, false);
    return true;
  });
});
