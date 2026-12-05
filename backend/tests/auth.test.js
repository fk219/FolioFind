const request = require("supertest");
const createApp = require("../src/app");
const { createTestDb } = require("./testDb");

describe("auth", () => {
  let app;
  let cleanup;
  let collections;

  beforeAll(async () => {
    const db = await createTestDb();
    cleanup = db.cleanup;
    collections = db.collections;
    app = createApp({ collections: db.collections });
  });

  afterAll(async () => {
    await cleanup();
  });

  describe("POST /api/auth/register", () => {
    test("register returns token + user with 201 status", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "u1@example.com", password: "password123" });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.email).toBe("u1@example.com");
      expect(res.body.user.role).toBe("user");
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    test("register with duplicate email returns 409 conflict", async () => {
      await request(app)
        .post("/api/auth/register")
        .send({ email: "duplicate@example.com", password: "password123" });

      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "duplicate@example.com", password: "password456" });

      expect(res.status).toBe(409);
      expect(res.body.error).toBeDefined();
    });

    test("register with invalid email returns 400", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "not-an-email", password: "password123" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    test("register with missing password returns 400", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "test@example.com" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    test("register with weak password returns 400", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "test@example.com", password: "weak" });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe("POST /api/auth/login", () => {
    test("login works after register", async () => {
      await request(app)
        .post("/api/auth/register")
        .send({ email: "user2@example.com", password: "password123" });

      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "user2@example.com", password: "password123" });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.email).toBe("user2@example.com");
    });

    test("login with wrong password returns 401", async () => {
      await request(app)
        .post("/api/auth/register")
        .send({ email: "user3@example.com", password: "correctPassword123" });

      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "user3@example.com", password: "wrongPassword123" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });

    test("login with non-existent email returns 401", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "nonexistent@example.com", password: "password123" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });

    test("login with missing email returns 400", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ password: "password123" });

      expect(res.status).toBe(400);
    });

    test("login with missing password returns 400", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "test@example.com" });

      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/auth/me", () => {
    test("me requires token and returns 401", async () => {
      const res = await request(app).get("/api/auth/me");
      expect(res.status).toBe(401);
    });

    test("me returns current user info with valid token", async () => {
      const registerRes = await request(app)
        .post("/api/auth/register")
        .send({ email: "user4@example.com", password: "password123" });

      const token = registerRes.body.token;

      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe("user4@example.com");
      expect(res.body.user.role).toBe("user");
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    test("me returns 401 with invalid token", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid-token-xyz");

      expect(res.status).toBe(401);
    });

    test("me returns 401 with malformed auth header", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "InvalidFormat token");

      expect(res.status).toBe(401);
    });
  });

  describe("email verification", () => {
    test("a verification link marks the email verified once", async () => {
      const register = await request(app).post("/api/auth/register").send({
        email: "verify-one@example.com",
        password: "password123",
        fullName: "Verify One"
      });

      expect(register.status).toBe(201);
      expect(register.body.devVerificationToken).toBeTruthy();

      const before = await collections.users.findOne({ email: "verify-one@example.com" });
      expect(before.emailVerified).toBe(false);

      const verified = await request(app)
        .get("/api/auth/verify-email")
        .query({ token: register.body.devVerificationToken });

      expect(verified.status).toBe(200);
      expect(verified.body.user.emailVerified).toBe(true);

      const stored = await collections.users.findOne({ email: "verify-one@example.com" });
      expect(stored.emailVerified).toBe(true);
      expect(stored.verificationTokenHash).toBeUndefined();

      const replay = await request(app)
        .get("/api/auth/verify-email")
        .query({ token: register.body.devVerificationToken });
      expect(replay.status).toBe(400);
    });

    test("resending verification rotates the token", async () => {
      const register = await request(app).post("/api/auth/register").send({
        email: "verify-two@example.com",
        password: "password123"
      });
      const firstToken = register.body.devVerificationToken;

      const resent = await request(app)
        .post("/api/auth/resend-verification")
        .send({ email: "verify-two@example.com" });

      expect(resent.status).toBe(202);
      expect(resent.body.devVerificationToken).toBeTruthy();
      expect(resent.body.devVerificationToken).not.toBe(firstToken);

      const oldToken = await request(app)
        .get("/api/auth/verify-email")
        .query({ token: firstToken });
      expect(oldToken.status).toBe(400);

      const newToken = await request(app)
        .get("/api/auth/verify-email")
        .query({ token: resent.body.devVerificationToken });
      expect(newToken.status).toBe(200);
    });

    test("verification can be required before login", async () => {
      const config = require("../src/config");
      const previous = config.requireEmailVerification;
      config.requireEmailVerification = true;

      try {
        const register = await request(app).post("/api/auth/register").send({
          email: "verify-required@example.com",
          password: "password123"
        });

        expect(register.status).toBe(201);
        expect(register.body.token).toBeUndefined();
        expect(register.body.requiresVerification).toBe(true);

        const blocked = await request(app).post("/api/auth/login").send({
          email: "verify-required@example.com",
          password: "password123"
        });
        expect(blocked.status).toBe(403);
        expect(blocked.body.code).toBe("EMAIL_NOT_VERIFIED");

        await request(app)
          .get("/api/auth/verify-email")
          .query({ token: register.body.devVerificationToken });

        const login = await request(app).post("/api/auth/login").send({
          email: "verify-required@example.com",
          password: "password123"
        });
        expect(login.status).toBe(200);
        expect(login.body.token).toBeTruthy();
      } finally {
        config.requireEmailVerification = previous;
      }
    });
  });

  describe("password reset", () => {
    test("reset changes the password, revokes old tokens, and is single-use", async () => {
      const register = await request(app).post("/api/auth/register").send({
        email: "reset-one@example.com",
        password: "oldPassword123"
      });
      const oldToken = register.body.token;

      const forgot = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: "reset-one@example.com" });

      expect(forgot.status).toBe(202);
      expect(forgot.body.devResetToken).toBeTruthy();

      const reset = await request(app)
        .post("/api/auth/reset-password")
        .send({ token: forgot.body.devResetToken, newPassword: "newPassword123" });

      expect(reset.status).toBe(200);
      expect(reset.body.reset).toBe(true);

      const oldSession = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${oldToken}`);
      expect(oldSession.status).toBe(401);

      const oldLogin = await request(app).post("/api/auth/login").send({
        email: "reset-one@example.com",
        password: "oldPassword123"
      });
      expect(oldLogin.status).toBe(401);

      const newLogin = await request(app).post("/api/auth/login").send({
        email: "reset-one@example.com",
        password: "newPassword123"
      });
      expect(newLogin.status).toBe(200);

      const replay = await request(app)
        .post("/api/auth/reset-password")
        .send({ token: forgot.body.devResetToken, newPassword: "anotherPassword123" });
      expect(replay.status).toBe(400);
    });

    test("an expired reset token is rejected", async () => {
      await request(app).post("/api/auth/register").send({
        email: "reset-expired@example.com",
        password: "oldPassword123"
      });

      const forgot = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: "reset-expired@example.com" });

      await collections.users.updateOne(
        { email: "reset-expired@example.com" },
        { $set: { resetTokenExpiresAt: new Date(Date.now() - 1000) } }
      );

      const reset = await request(app)
        .post("/api/auth/reset-password")
        .send({ token: forgot.body.devResetToken, newPassword: "newPassword123" });

      expect(reset.status).toBe(400);
    });

    test("an unknown email gets the same reset response without a token", async () => {
      const res = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: "missing-reader@example.com" });

      expect(res.status).toBe(202);
      expect(res.body.success).toBe(true);
      expect(res.body.devResetToken).toBeUndefined();
    });

    test("two concurrent resets with one link apply once", async () => {
      await request(app).post("/api/auth/register").send({
        email: "reset-race@example.com",
        password: "oldPassword123"
      });

      const forgot = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: "reset-race@example.com" });

      const token = forgot.body.devResetToken;
      const [first, second] = await Promise.all([
        request(app)
          .post("/api/auth/reset-password")
          .send({ token, newPassword: "firstPassword123" }),
        request(app)
          .post("/api/auth/reset-password")
          .send({ token, newPassword: "secondPassword123" })
      ]);

      expect([first.status, second.status].sort()).toEqual([200, 400]);

      const winner = first.status === 200 ? "firstPassword123" : "secondPassword123";
      const login = await request(app).post("/api/auth/login").send({
        email: "reset-race@example.com",
        password: winner
      });
      expect(login.status).toBe(200);
    });

    test("production refuses recovery mail when the transport is not configured", async () => {
      const config = require("../src/config");
      const previous = {
        nodeEnv: config.nodeEnv,
        mailMode: config.mailMode,
        resendApiKey: config.resendApiKey
      };
      config.nodeEnv = "production";
      config.mailMode = "log";
      config.resendApiKey = "";

      try {
        const res = await request(app)
          .post("/api/auth/forgot-password")
          .send({ email: "reader@foliofind.example" });

        expect(res.status).toBe(503);
        expect(res.body.error).toBe("SERVICE_UNAVAILABLE");
        expect(res.body.code).toBe("MAIL_NOT_CONFIGURED");
      } finally {
        Object.assign(config, previous);
      }
    });
  });
});
