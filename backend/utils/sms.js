// SMS Service Utility
// In a production environment, this would integrate with a gateway like Twilio or Fast2SMS.
// Since Firebase Cloud Messaging is primarily for Push Notifications and Firebase Auth is for Auth OTPs,
// we simulate the SMS sending here for job verification OTPs.

const sendSms = async (phoneNumber, message) => {
  try {
    // Log the SMS to the console for testing
    console.log(`\n================ SIMULATED SMS ================`);
    console.log(`To: ${phoneNumber}`);
    console.log(`Message: ${message}`);
    console.log(`=================================================\n`);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return true;
  } catch (err) {
    console.error('Failed to send SMS:', err.message);
    return false;
  }
};

module.exports = { sendSms };
