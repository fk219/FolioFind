const crypto = require("crypto");
const config = require("../config");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {
  jwtSecret,
  jwtExpiresIn,
  adminEmail,
  adminPassword,
  verifyTokenTtlMinutes,
  resetTokenTtlMinutes
} = config;
const { sendVerificationEmail, sendPasswordResetEmail } = require("../services/mailService");

function assertJwtSecret() {
  if (!jwtSecret) {
    const err = new Error("Server misconfigured: missing JWT_SECRET");
    err.statusCode = 500;
    throw err;
  }
}

function assertMailDeliveryConfigured() {
  if (
    config.nodeEnv === "production" &&
    (config.mailMode !== "resend" || !config.resendApiKey)
  ) {
    const err = new Error(
      "Email delivery is not configured on this deployment. Set MAIL_MODE=resend and RESEND_API_KEY."
    );
    err.statusCode = 503;
    err.code = "MAIL_NOT_CONFIGURED";
    throw err;
  }
}

function signToken(user) {
  assertJwtSecret();
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      role: user.role,
      fullName: user.fullName || "",
      tv: Number(user.tokenVersion || 0)
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
}

const publicUser = (user) => ({
  _id: user._id,
  email: user.email,
  fullName: user.fullName || "",
  role: user.role,
  emailVerified: Boolean(user.emailVerified)
});

const newToken = () => crypto.randomBytes(32).toString("hex");
const hashToken = (token) => crypto.createHash("sha256").update(String(token)).digest("hex");

async function ensureUserIndexes(collections) {
  await collections.users.createIndex({ email: 1 }, { unique: true });
  await collections.users.createIndex(
    { verificationTokenHash: 1 },
    { sparse: true, name: "verification_token" }
  );
  await collections.users.createIndex(
    { resetTokenHash: 1 },
    { sparse: true, name: "password_reset_token" }
  );
}

async function seedDemoReaderIfNeeded(collections) {
  await ensureUserIndexes(collections);

  const email = process.env.DEMO_READER_EMAIL || "reader@foliofind.example";
  const password = process.env.DEMO_READER_PASSWORD || "FolioFind123!";
  const passwordHash = await bcrypt.hash(password, 10);

  await collections.users.updateOne(
    { email },
    {
      $set: {
        email,
        passwordHash,
        fullName: "Demo Reader",
        role: "user",
        emailVerified: true
      },
      $setOnInsert: {
        createdAt: new Date(),
        tokenVersion: 0
      }
    },
    { upsert: true }
  );
}

async function seedAdminIfNeeded(collections) {
  await ensureUserIndexes(collections);

  if (!adminEmail || !adminPassword) return;
  const existing = await collections.users.findOne({ email: adminEmail });
  if (existing) {
    if (!existing.emailVerified) {
      await collections.users.updateOne(
        { _id: existing._id },
        { $set: { emailVerified: true } }
      );
    }
    return;
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await collections.users.insertOne({
    email: adminEmail,
    passwordHash,
    role: "admin",
    fullName: "Store Owner",
    emailVerified: true,
    tokenVersion: 0,
    createdAt: new Date()
  });
}

async function issueVerification(collections, user) {
  const token = newToken();
  const now = new Date();
  await collections.users.updateOne(
    { _id: user._id },
    {
      $set: {
        verificationTokenHash: hashToken(token),
        verificationTokenExpiresAt: new Date(
          now.getTime() + Math.max(5, verifyTokenTtlMinutes) * 60 * 1000
        ),
        verificationSentAt: now
      }
    }
  );

  await sendVerificationEmail({
    to: user.email,
    fullName: user.fullName,
    token
  }).catch((error) => {
    process.stderr.write(`Verification email failed: ${error.message}\n`);
  });

  return token;
}

async function register(collections, payload) {
  if (config.requireEmailVerification) assertMailDeliveryConfigured();
  await ensureUserIndexes(collections);

  const exists = await collections.users.findOne({ email: payload.email });
  if (exists) {
    const err = new Error("Email already in use");
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const user = {
    email: payload.email,
    passwordHash,
    fullName: payload.fullName || "",
    role: "user",
    emailVerified: false,
    tokenVersion: 0,
    createdAt: new Date()
  };

  const result = await collections.users.insertOne(user);
  user._id = result.insertedId;
  const verificationToken = await issueVerification(collections, user);

  return {
    ...(config.requireEmailVerification
      ? { requiresVerification: true, user: publicUser(user) }
      : { token: signToken(user), user: publicUser(user) }),
    ...(config.nodeEnv === "test" ? { devVerificationToken: verificationToken } : {})
  };
}

async function login(collections, payload) {
  const user = await collections.users.findOne({ email: payload.email });
  if (!user) {
    const err = new Error("Invalid email or password");
    err.statusCode = 401;
    throw err;
  }

  const ok = await bcrypt.compare(payload.password, user.passwordHash);
  if (!ok) {
    const err = new Error("Invalid email or password");
    err.statusCode = 401;
    throw err;
  }

  if (config.requireEmailVerification && !user.emailVerified) {
    const err = new Error("Verify your email before signing in");
    err.statusCode = 403;
    err.code = "EMAIL_NOT_VERIFIED";
    throw err;
  }

  return { token: signToken(user), user: publicUser(user) };
}

async function verifyEmail(collections, token) {
  const now = new Date();
  const user = await collections.users.findOne({
    verificationTokenHash: hashToken(token),
    verificationTokenExpiresAt: { $gt: now }
  });

  if (!user) {
    const err = new Error("This verification link is invalid or has expired");
    err.statusCode = 400;
    throw err;
  }

  await collections.users.updateOne(
    { _id: user._id },
    {
      $set: { emailVerified: true, emailVerifiedAt: now },
      $unset: {
        verificationTokenHash: "",
        verificationTokenExpiresAt: "",
        verificationSentAt: ""
      }
    }
  );

  return { user: publicUser({ ...user, emailVerified: true }) };
}

async function resendVerification(collections, email) {
  assertMailDeliveryConfigured();
  const user = await collections.users.findOne({ email });
  if (!user || user.emailVerified) return {};

  const token = await issueVerification(collections, user);
  return config.nodeEnv === "test" ? { devVerificationToken: token } : {};
}

async function issuePasswordReset(collections, user) {
  const token = newToken();
  const now = new Date();
  await collections.users.updateOne(
    { _id: user._id },
    {
      $set: {
        resetTokenHash: hashToken(token),
        resetTokenExpiresAt: new Date(
          now.getTime() + Math.max(5, resetTokenTtlMinutes) * 60 * 1000
        ),
        resetRequestedAt: now
      }
    }
  );

  await sendPasswordResetEmail({
    to: user.email,
    fullName: user.fullName,
    token
  }).catch((error) => {
    process.stderr.write(`Password reset email failed: ${error.message}\n`);
  });

  return token;
}

async function forgotPassword(collections, email) {
  assertMailDeliveryConfigured();
  const user = await collections.users.findOne({ email });
  if (!user) return { sent: true };

  const token = await issuePasswordReset(collections, user);
  return {
    sent: true,
    ...(config.nodeEnv === "test" ? { devResetToken: token } : {})
  };
}

async function resetPassword(collections, token, newPassword) {
  const now = new Date();
  const user = await collections.users.findOne({
    resetTokenHash: hashToken(token),
    resetTokenExpiresAt: { $gt: now }
  });

  if (!user) {
    const err = new Error("This reset link is invalid or has expired");
    err.statusCode = 400;
    throw err;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const result = await collections.users.updateOne(
    { _id: user._id, resetTokenHash: hashToken(token) },
    {
      $set: {
        passwordHash,
        emailVerified: true,
        tokenVersion: Number(user.tokenVersion || 0) + 1
      },
      $unset: {
        resetTokenHash: "",
        resetTokenExpiresAt: "",
        resetRequestedAt: ""
      }
    }
  );

  if (result.matchedCount === 0) {
    // Another request consumed the same link between the read and the write.
    const err = new Error("This reset link is invalid or has expired");
    err.statusCode = 400;
    throw err;
  }

  return { reset: true };
}

module.exports = {
  seedAdminIfNeeded,
  seedDemoReaderIfNeeded,
  register,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword
};
