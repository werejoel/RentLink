# Mobile money subscriptions

RentLink subscriptions cost UGX 12,000 for 7 days. Each renewal is a new customer-approved mobile-money payment. The app does not collect card data or initiate automatic debits.

## Database

Apply `drizzle/migrations/0001_mobile_money_subscriptions.sql` to the Supabase project after the existing core migration. It creates private subscription/payment tables and removes direct client reads of listing descriptions, amenities, exact addresses, coordinates, and landlord phone numbers. Apply this migration before deploying the app/API changes.

## Backend secrets

Set these only in the backend environment (never in Expo `EXPO_PUBLIC_*` variables or client code):

```text
SUPABASE_URL
SUPABASE_SECRET_KEY
MTN_MOMO_SUBSCRIPTION_KEY
MTN_MOMO_USER_ID
MTN_MOMO_API_KEY
AIRTEL_MONEY_CLIENT_ID
AIRTEL_MONEY_CLIENT_SECRET
```

Optional endpoint settings:

```text
MTN_MOMO_BASE_URL=https://sandbox.momodeveloper.mtn.com
MTN_MOMO_TARGET_ENVIRONMENT=sandbox
AIRTEL_MONEY_BASE_URL=https://openapiuat.airtel.africa
```

Defaults select the providers' test environments. Configure production endpoints and credentials only after each provider has approved the merchant account. Restart the backend after setting secrets.

Create test credentials through the [MTN MoMo Developer Portal](https://momodeveloper.mtn.com/) and [Airtel Africa Developer Portal](https://developers.airtel.africa/). Use the provider's Uganda collection product for UGX.

## Checkout behavior

Signed-in customers choose MTN MoMo or Airtel Money and enter a Uganda mobile number. The backend fixes the charge at UGX 12,000, initiates checkout, and polls the provider's status API. Only a provider-confirmed successful payment matching the expected amount, UGX currency, and payment reference grants seven days. The database function makes subscription extension idempotent.

Without credentials, checkout returns a configuration error; it never creates a paid entitlement. Provider sandbox checkout and production activation still need to be tested with merchant credentials before taking real payments.
