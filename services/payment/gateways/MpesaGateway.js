const SANDBOX_BASE    = 'https://sandbox.safaricom.co.ke';
const PRODUCTION_BASE = 'https://api.safaricom.co.ke';

export class MpesaGateway {
  constructor({ consumerKey, consumerSecret, shortcode, passkey, callbackUrl, environment = 'sandbox' }) {
    this.consumerKey    = consumerKey;
    this.consumerSecret = consumerSecret;
    this.shortcode      = shortcode;
    this.passkey        = passkey;
    this.callbackUrl    = callbackUrl;
    this.baseUrl        = environment === 'production' ? PRODUCTION_BASE : SANDBOX_BASE;
    this._tokenCache    = null;
    this._tokenExpiry   = null;
  }

  // ── Auth ────────────────────────────────────────────────────

  async getAccessToken() {
    if (this._tokenCache && this._tokenExpiry && Date.now() < this._tokenExpiry) {
      return this._tokenCache;
    }

    const credentials = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
    const url = `${this.baseUrl}/oauth/v1/generate?grant_type=client_credentials`;

    const response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Basic ${credentials}` },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`M-Pesa auth failed [${response.status}]: ${text}`);
    }

    const { access_token, expires_in } = await response.json();
    this._tokenCache  = access_token;
    // Refresh 60 s before expiry to avoid mid-request expirations
    this._tokenExpiry = Date.now() + (Number(expires_in) - 60) * 1000;
    return this._tokenCache;
  }

  // ── Helpers ─────────────────────────────────────────────────

  _getTimestamp() {
    // Format: YYYYMMDDHHmmss
    return new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
  }

  _buildPassword(timestamp) {
    const raw = `${this.shortcode}${this.passkey}${timestamp}`;
    return Buffer.from(raw).toString('base64');
  }

  _normalizePhone(phone) {
    const digits = String(phone).replace(/\D/g, '');
    if (digits.startsWith('254') && digits.length === 12) return digits;
    if (digits.startsWith('0')   && digits.length === 10) return `254${digits.slice(1)}`;
    if (digits.startsWith('7')   && digits.length === 9)  return `254${digits}`;
    throw new Error(`Invalid Safaricom phone number: "${phone}". Expected format: 07XXXXXXXX or 2547XXXXXXXX`);
  }

  // ── STK Push ────────────────────────────────────────────────

  async initiatePayment({ amount, phone, accountReference, transactionDesc }) {
    const token     = await this.getAccessToken();
    const timestamp = this._getTimestamp();
    const password  = this._buildPassword(timestamp);
    const msisdn    = this._normalizePhone(phone);

    const body = {
      BusinessShortCode: String(this.shortcode),
      Password:          password,
      Timestamp:         timestamp,
      TransactionType:   'CustomerPayBillOnline',
      Amount:            Math.round(amount),
      PartyA:            msisdn,
      PartyB:            String(this.shortcode),
      PhoneNumber:       msisdn,
      CallBackURL:       this.callbackUrl,
      AccountReference:  String(accountReference).slice(0, 12),
      TransactionDesc:   String(transactionDesc).slice(0, 13),
    };

    const response = await fetch(`${this.baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method:  'POST',
      headers: {
        Authorization:  `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok || data.ResponseCode !== '0') {
      throw new Error(
        `STK push failed: ${data.ResponseDescription || data.errorMessage || JSON.stringify(data)}`
      );
    }

    return {
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID,
      responseCode:      data.ResponseCode,
      customerMessage:   data.CustomerMessage,
    };
  }

  // ── STK Push Query ──────────────────────────────────────────

  async querySTKPush(checkoutRequestId) {
    const token     = await this.getAccessToken();
    const timestamp = this._getTimestamp();
    const password  = this._buildPassword(timestamp);

    const body = {
      BusinessShortCode: String(this.shortcode),
      Password:          password,
      Timestamp:         timestamp,
      CheckoutRequestID: checkoutRequestId,
    };

    const response = await fetch(`${this.baseUrl}/mpesa/stkpushquery/v1/query`, {
      method:  'POST',
      headers: {
        Authorization:  `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data       = await response.json();
    const resultCode = Number(data.ResultCode ?? -1);

    return {
      checkoutRequestId,
      resultCode,
      resultDesc: data.ResultDesc || data.errorMessage || 'Unknown',
      success:    resultCode === 0,
    };
  }

  // ── Callback parsing ────────────────────────────────────────

  parseCallback(payload) {
    const callback = payload?.Body?.stkCallback;
    if (!callback) throw new Error('Invalid M-Pesa callback: missing Body.stkCallback');

    const result = {
      merchantRequestId:  callback.MerchantRequestID,
      checkoutRequestId:  callback.CheckoutRequestID,
      resultCode:         callback.ResultCode,
      resultDesc:         callback.ResultDesc,
      success:            callback.ResultCode === 0,
      amount:             null,
      mpesaReceiptNumber: null,
      transactionDate:    null,
      phoneNumber:        null,
    };

    if (result.success && callback.CallbackMetadata?.Item) {
      for (const item of callback.CallbackMetadata.Item) {
        if (item.Name === 'Amount')             result.amount             = item.Value;
        if (item.Name === 'MpesaReceiptNumber') result.mpesaReceiptNumber = item.Value;
        if (item.Name === 'TransactionDate')    result.transactionDate    = item.Value;
        if (item.Name === 'PhoneNumber')        result.phoneNumber        = String(item.Value);
      }
    }

    return result;
  }
}
