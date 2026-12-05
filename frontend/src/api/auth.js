import { http } from "./http";

export function register({ email, password, fullName }) {
  return http("/api/auth/register", { method: "POST", body: { email, password, fullName } });
}

export function login({ email, password }) {
  return http("/api/auth/login", { method: "POST", body: { email, password } });
}

export function me({ token }) {
  return http("/api/auth/me", { token });
}

export function verifyEmail(token) {
  return http(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
}

export function resendVerification(email) {
  return http("/api/auth/resend-verification", { method: "POST", body: { email } });
}

export function forgotPassword(email) {
  return http("/api/auth/forgot-password", { method: "POST", body: { email } });
}

export function resetPassword(token, newPassword) {
  return http("/api/auth/reset-password", { method: "POST", body: { token, newPassword } });
}

