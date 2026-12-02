import { http } from "./http";

export const createOrder = async ({ token, payload }) =>
  http("/api/orders", { method: "POST", token, body: payload });

export const getMyOrders = async (token) => http("/api/orders/mine", { token });

export const getSellerOrders = async (token) => http("/api/orders/seller", { token });

export const getOrder = async (token, id) => http(`/api/orders/${id}`, { token });

export const orderAction = async (token, id, action) =>
  http(`/api/orders/${id}/${action}`, { method: "POST", token, body: {} });
