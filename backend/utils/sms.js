// SMS Service Utility
// Supports Twilio when credentials are configured, and falls back to a local log when not.

let twilioClient = null;
try {
  twilioClient = require('twilio');
} catch (err) {
  console.warn('Twilio SDK not installed yet. Run npm install twilio to enable real SMS delivery.');
}

const normalizePhoneNumber = (phoneNumber) => {
  if (!phoneNumber) return '';
  const value = String(phoneNumber).trim();
  if (!value) return '';
  if (value.startsWith('+')) return value;

  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  if (digits.length > 10 && digits.startsWith('91')) return `+${digits}`;
  return `+${digits}`;
};

const sendSms = async (phoneNumber, message) => {
  try {
    const formattedPhone = normalizePhoneNumber(phoneNumber);
    if (!formattedPhone) {
      console.error('SMS send skipped: phone number is missing or invalid.');
      return false;
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (twilioClient && accountSid && authToken && fromNumber) {
      const client = twilioClient(accountSid, authToken);
      const result = await client.messages.create({
        body: message,
        from: fromNumber,
        to: formattedPhone,
      });
      console.log(`SMS sent successfully to ${formattedPhone} via Twilio. SID: ${result.sid}`);
      return true;
    }

    console.warn(`SMS provider not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER to send real SMS to ${formattedPhone}.`);
    console.log(`\n================ SMS DEBUG ================`);
    console.log(`To: ${formattedPhone}`);
    console.log(`Message: ${message}`);
    console.log(`=================================================\n`);
    return false;
  } catch (err) {
    console.error('Failed to send SMS:', err.message);
    return false;
  }
};

module.exports = { sendSms, normalizePhoneNumber };
