import { apiError, ApiRouteError } from "./api-route";

export type MobileMoneyProvider = "mtn_momo" | "airtel_money";
export type ProviderPaymentState = "pending" | "successful" | "failed";

const AMOUNT_UGX = 12_000;
const UG_MTN_TARGET = process.env["MTN_MOMO_TARGET_ENVIRONMENT"] ?? "sandbox";
const tokenCache = new Map<MobileMoneyProvider, { token: string; expiresAt: number }>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw apiError(503, `${name} is not configured on the server.`);
  return value;
}

function baseUrl(name: string, fallback: string): string {
  return (process.env[name]?.trim() || fallback).replace(/\/+$/, "");
}

export function normalizeUgandanMobile(value: string): string {
  const digits = value.trim().replace(/[\s()-]/g, "");
  const normalized = digits.startsWith("+256")
    ? digits.slice(1)
    : digits.startsWith("0")
      ? `256${digits.slice(1)}`
      : digits.startsWith("256")
        ? digits
        : `256${digits}`;
  if (!/^2567\d{8}$/.test(normalized)) throw apiError(400, "Enter a valid Uganda mobile number.");
  return normalized;
}

export function assertMobileMoneyConfigured(provider: MobileMoneyProvider): void {
  if (provider === "mtn_momo") {
    required("MTN_MOMO_SUBSCRIPTION_KEY");
    required("MTN_MOMO_USER_ID");
    required("MTN_MOMO_API_KEY");
    return;
  }
  required("AIRTEL_MONEY_CLIENT_ID");
  required("AIRTEL_MONEY_CLIENT_SECRET");
}

async function providerFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) });
    if (!response.ok)
      throw apiError(502, "The mobile-money provider could not process the request.");
    return response;
  } catch (error) {
    if (error instanceof ApiRouteError) throw error;
    throw apiError(
      502,
      "The mobile-money provider could not be reached. Check the payment status before retrying.",
    );
  }
}

async function responseJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const value: unknown = await response.json();
    if (!isRecord(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw apiError(502, "The mobile-money provider returned an invalid response.");
  }
}

async function mtnToken(): Promise<string> {
  const cached = tokenCache.get("mtn_momo");
  if (cached && cached.expiresAt > Date.now() + 30_000) return cached.token;
  const base = baseUrl("MTN_MOMO_BASE_URL", "https://sandbox.momodeveloper.mtn.com");
  const subscriptionKey = required("MTN_MOMO_SUBSCRIPTION_KEY");
  const userId = required("MTN_MOMO_USER_ID");
  const apiKey = required("MTN_MOMO_API_KEY");
  const basic = btoa(`${userId}:${apiKey}`);
  const response = await providerFetch(`${base}/collection/token/`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Ocp-Apim-Subscription-Key": subscriptionKey,
    },
  });
  const body = await responseJson(response);
  if (typeof body["access_token"] !== "string")
    throw apiError(502, "MTN MoMo did not return an access token.");
  const token = body["access_token"];
  tokenCache.set("mtn_momo", {
    token,
    expiresAt: Date.now() + Math.max(60, Number(body["expires_in"]) || 300) * 1000,
  });
  return token;
}

async function airtelToken(): Promise<string> {
  const cached = tokenCache.get("airtel_money");
  if (cached && cached.expiresAt > Date.now() + 30_000) return cached.token;
  const base = baseUrl("AIRTEL_MONEY_BASE_URL", "https://openapiuat.airtel.africa");
  const response = await providerFetch(`${base}/auth/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "*/*" },
    body: JSON.stringify({
      client_id: required("AIRTEL_MONEY_CLIENT_ID"),
      client_secret: required("AIRTEL_MONEY_CLIENT_SECRET"),
      grant_type: "client_credentials",
    }),
  });
  const body = await responseJson(response);
  if (typeof body["access_token"] !== "string")
    throw apiError(502, "Airtel Money did not return an access token.");
  const token = body["access_token"];
  tokenCache.set("airtel_money", {
    token,
    expiresAt: Date.now() + Math.max(60, Number(body["expires_in"]) || 300) * 1000,
  });
  return token;
}

export async function requestMobileMoneyPayment(input: {
  provider: MobileMoneyProvider;
  phone: string;
  reference: string;
}): Promise<void> {
  if (input.provider === "mtn_momo") {
    const base = baseUrl("MTN_MOMO_BASE_URL", "https://sandbox.momodeveloper.mtn.com");
    const subscriptionKey = required("MTN_MOMO_SUBSCRIPTION_KEY");
    const token = await mtnToken();
    await providerFetch(`${base}/collection/v1_0/requesttopay`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Ocp-Apim-Subscription-Key": subscriptionKey,
        "X-Reference-Id": input.reference,
        "X-Target-Environment": UG_MTN_TARGET,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: String(AMOUNT_UGX),
        currency: "UGX",
        externalId: input.reference,
        payer: { partyIdType: "MSISDN", partyId: input.phone },
        payerMessage: "RentLink weekly access",
        payeeNote: "RentLink weekly access",
      }),
    });
    return;
  }

  const base = baseUrl("AIRTEL_MONEY_BASE_URL", "https://openapiuat.airtel.africa");
  const token = await airtelToken();
  await providerFetch(`${base}/merchant/v1/payments/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "*/*",
      "X-Country": "UG",
      "X-Currency": "UGX",
    },
    body: JSON.stringify({
      reference: "RentLink weekly access",
      subscriber: { country: "UG", currency: "UGX", msisdn: input.phone },
      transaction: {
        amount: AMOUNT_UGX,
        country: "UG",
        currency: "UGX",
        id: input.reference,
      },
    }),
  });
}

function normalizeState(value: unknown): ProviderPaymentState {
  if (typeof value !== "string") return "pending";
  const normalized = value.toUpperCase();
  if (["SUCCESSFUL", "SUCCESS", "TS"].includes(normalized)) return "successful";
  if (["FAILED", "FAILURE", "TF", "CANCELLED", "EXPIRED", "REJECTED"].includes(normalized)) return "failed";
  return "pending";
}

export async function checkMobileMoneyPayment(input: {
  provider: MobileMoneyProvider;
  reference: string;
}): Promise<{ state: ProviderPaymentState; providerStatus: string }> {
  if (input.provider === "mtn_momo") {
    const base = baseUrl("MTN_MOMO_BASE_URL", "https://sandbox.momodeveloper.mtn.com");
    const subscriptionKey = required("MTN_MOMO_SUBSCRIPTION_KEY");
    const token = await mtnToken();
    const response = await providerFetch(
      `${base}/collection/v1_0/requesttopay/${encodeURIComponent(input.reference)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Ocp-Apim-Subscription-Key": subscriptionKey,
          "X-Target-Environment": UG_MTN_TARGET,
        },
      },
    );
    const body = await responseJson(response);
    const providerStatus = typeof body["status"] === "string" ? body["status"] : "PENDING";
    const state = normalizeState(providerStatus);
    if (
      state === "successful" &&
      (Number(body["amount"]) !== AMOUNT_UGX ||
        body["currency"] !== "UGX" ||
        body["externalId"] !== input.reference)
    ) {
      throw apiError(
        502,
        "MTN MoMo did not confirm the expected amount, currency, and payment reference.",
      );
    }
    return { state, providerStatus };
  }

  const base = baseUrl("AIRTEL_MONEY_BASE_URL", "https://openapiuat.airtel.africa");
  const token = await airtelToken();
  const response = await providerFetch(
    `${base}/standard/v1/payments/${encodeURIComponent(input.reference)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "*/*",
        "X-Country": "UG",
        "X-Currency": "UGX",
      },
    },
  );
  const body = await responseJson(response);
  const data = body["data"];
  const transactionValue = isRecord(data) ? data["transaction"] : undefined;
  const transaction = isRecord(transactionValue) ? transactionValue : null;
  const providerStatus = String(transaction?.["status"] ?? "PENDING");
  const state = normalizeState(providerStatus);
  if (state === "successful" && transaction) {
    const values = transaction;
    if (
      Number(values["amount"]) !== AMOUNT_UGX ||
      values["currency"] !== "UGX" ||
      values["id"] !== input.reference
    ) {
      throw apiError(
        502,
        "Airtel Money did not confirm the expected amount, currency, and payment reference.",
      );
    }
  } else if (state === "successful") {
    throw apiError(502, "Airtel Money did not return verifiable transaction details.");
  }
  return { state, providerStatus };
}
