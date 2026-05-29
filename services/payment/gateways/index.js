import { MpesaGateway } from './MpesaGateway.js';

// Cached singletons — gateways are stateful (token cache) so reuse them
const instances = {};

function buildMpesaGateway() {
  const required = [
    'MPESA_CONSUMER_KEY',
    'MPESA_CONSUMER_SECRET',
    'MPESA_BUSINESS_SHORTCODE',
    'MPESA_PASSKEY',
    'MPESA_CALLBACK_BASE_URL',
  ];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(`Missing M-Pesa env vars: ${missing.join(', ')}`);
  }

  return new MpesaGateway({
    consumerKey:    process.env.MPESA_CONSUMER_KEY,
    consumerSecret: process.env.MPESA_CONSUMER_SECRET,
    shortcode:      Number(process.env.MPESA_BUSINESS_SHORTCODE),
    passkey:        process.env.MPESA_PASSKEY,
    callbackUrl:    `${process.env.MPESA_CALLBACK_BASE_URL}/api/payments/mpesa/callback`,
    environment:    process.env.MPESA_ENVIRONMENT || 'sandbox',
  });
}

const builders = {
  mpesa: buildMpesaGateway,
  // Register additional providers here, e.g.:
  // stripe: buildStripeGateway,
};

export function getGateway(provider = 'mpesa') {
  if (!instances[provider]) {
    const builder = builders[provider];
    if (!builder) throw new Error(`Unknown payment provider: "${provider}"`);
    instances[provider] = builder();
  }
  return instances[provider];
}
