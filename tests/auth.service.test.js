import { describe, expect, it, beforeEach } from "vitest";
import { loginUser, logoutUser, readStoredSession } from "../src/services/auth.service";

describe("auth.service", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("rejects empty credentials", async () => {
    await expect(loginUser({ username: "", password: "123" })).rejects.toThrow();
    await expect(loginUser({ username: "admin", password: "" })).rejects.toThrow();
  });

  it("persists demo session and clears on logout", async () => {
    const session = await loginUser({ username: "officer1", password: "secret", role: "ulb" });
    expect(session.authenticated).toBe(true);
    expect(session.user.username).toBe("officer1");
    expect(session.role).toBe("ulb");

    const stored = readStoredSession();
    expect(stored?.authenticated).toBe(true);

    logoutUser();
    expect(readStoredSession()).toBeNull();
  });
});
