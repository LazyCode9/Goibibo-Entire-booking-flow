import 'dotenv/config';

export function getBookingConfig(env = process.env) {
  const fromQuery = env.BUS_FROM_QUERY?.trim();
  const toQuery = env.BUS_TO_QUERY?.trim();
  if (!fromQuery || !toQuery) {
    throw new Error('Set BUS_FROM_QUERY and BUS_TO_QUERY in .env before running the booking flow.');
  }

  const pincode = env.BILLING_PINCODE?.trim() || '500081';
  if (!/^\d{6}$/.test(pincode)) {
    throw new Error('BILLING_PINCODE must be a six-digit postal code.');
  }

  return {
    fromQuery,
    toQuery,
    billingState: env.BILLING_STATE?.trim() || 'Telangana',
    billingPincode: pincode
  };
}
