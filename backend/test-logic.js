const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const { sendInvoiceEmail, sendStatusUpdateEmail } = require('./utils/email');

async function test() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const user = { name: "Test User", email: process.env.EMAIL_USER };
  const booking = {
    _id: new mongoose.Types.ObjectId(),
    service: "plumber",
    subService: "Tap Repair",
    amount: 500,
    platformFee: 50,
    provider: { user: { name: "Pro Name" } }
  };

  try {
    console.log("Testing invoice...");
    await sendInvoiceEmail(user, booking);
    console.log("Invoice sent.");

    console.log("Testing status update in_progress...");
    await sendStatusUpdateEmail(user, booking, "in_progress");
    console.log("Status in_progress sent.");
    
    console.log("Testing status update completed...");
    await sendStatusUpdateEmail(user, booking, "completed");
    console.log("Status completed sent.");

  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

test();
