const nodemailer = require('nodemailer');
const { sendSms } = require('./sms');

const sendSmsFallback = (phone, msg) => {
  if (!phone) return;
  const target = phone.startsWith('+') ? phone : `+91${phone}`;
  sendSms(target, msg).catch(err => console.error('SMS fallback failed:', err));
};

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // App password from Gmail
  },
});

const sendEmail = async ({ to, subject, html, attachments }) => {
  try {
    await transporter.sendMail({
      from: `"FixIt" <${process.env.EMAIL_USER}>`,
      to, subject, html, attachments,
    });
    return true;
  } catch (err) {
    console.warn('Email send failed:', err.message);
    return false;
  }
};

// Verification email template
const sendVerificationEmail = async (user, verifyUrl) => {
  sendSmsFallback(user.phone, `Hi ${user.name}, please verify your FixIt account using this link: ${verifyUrl}`);
  return sendEmail({
    to: user.email,
    subject: 'Verify your FixIt account',
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 12px;">Verify your email</h2>
        <p style="color:#555;line-height:1.7;">Hi ${user.name}, click the button below to verify your email address and activate your FixIt account.</p>
        <a href="${verifyUrl}" style="display:inline-block;margin:24px 0;padding:14px 32px;background:#FF4500;color:#fff;text-decoration:none;border-radius:100px;font-weight:700;font-size:16px;">
          Verify my email →
        </a>
        <p style="color:#aaa;font-size:13px;">This link expires in 24 hours. If you didn't create a FixIt account, ignore this email.</p>
      </div>
    `,
  });
};

// Password reset email template
const sendPasswordResetEmail = async (user, resetUrl) => {
  sendSmsFallback(user.phone, `Hi ${user.name}, you requested a password reset. Use this link to reset it: ${resetUrl}. Link expires in 10 minutes.`);
  return sendEmail({
    to: user.email,
    subject: 'Reset your FixIt password',
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 12px;">Reset your password</h2>
        <p style="color:#555;line-height:1.7;">Hi ${user.name}, we received a request to reset your password. Click below to create a new one.</p>
        <a href="${resetUrl}" style="display:inline-block;margin:24px 0;padding:14px 32px;background:#FF4500;color:#fff;text-decoration:none;border-radius:100px;font-weight:700;font-size:16px;">
          Reset password →
        </a>
        <p style="color:#aaa;font-size:13px;">This link expires in 10 minutes. If you didn't request this, ignore this email.</p>
      </div>
    `,
  });
};

// Invoice email template
const sendInvoiceEmail = async (user, booking) => {
  sendSmsFallback(user.phone, `Hi ${user.name}, your payment for Booking #${booking._id.toString().slice(-6).toUpperCase()} was successful. Total paid: ₹${booking.finalPaidAmount || (booking.amount + booking.platformFee)}. Thanks for using FixIt!`);
  return sendEmail({
    to: user.email,
    subject: `Payment Successful - Invoice for Booking #${booking._id.toString().slice(-6).toUpperCase()}`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 12px;">Payment Receipt</h2>
        <p style="color:#555;line-height:1.7;">Hi ${user.name}, your payment was successful. Here is your receipt:</p>
        <div style="background:#f9f9f9;padding:16px;border-radius:8px;margin-bottom:20px;">
          <p style="margin:4px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
          <p style="margin:4px 0;"><strong>Service:</strong> ${booking.subService || booking.service}</p>
          <p style="margin:4px 0;"><strong>Base Amount:</strong> ₹${booking.amount}</p>
          <p style="margin:4px 0;"><strong>Other Fees (5%):</strong> ₹${booking.platformFee}</p>
          <p style="margin:4px 0;"><strong>Payment Processing Fee:</strong> ₹${booking.paymentProcessingFee || 0}</p>
          <hr style="border:0;border-top:1px solid #ddd;margin:12px 0;"/>
          <p style="margin:4px 0;font-size:18px;"><strong>Total Paid:</strong> ₹${booking.finalPaidAmount || (booking.amount + booking.platformFee)}</p>
        </div>
        <p style="color:#aaa;font-size:13px;">Thank you for using FixIt!</p>
      </div>
    `,
  });
};

// Status update email template
const sendStatusUpdateEmail = async (user, booking, status, role) => {
  let statusMsg, subjectStr, title;
  
  if (role === 'customer') {
    statusMsg = status === 'in_progress' ? 'has started your job and is currently in progress.' : 'has completed your job.';
    subjectStr = status === 'in_progress' ? 'Job Started' : 'Job Completed';
    title = `Hi ${user.name}, your service provider <strong>${booking.provider?.user?.name || 'Provider'}</strong> ${statusMsg}`;
    sendSmsFallback(user.phone, `Hi ${user.name}, your provider ${booking.provider?.user?.name || 'Provider'} has marked Booking #${booking._id.toString().slice(-6).toUpperCase()} as ${status === 'in_progress' ? 'started' : 'completed'}.`);
  } else {
    statusMsg = status === 'in_progress' ? 'started and is currently in progress.' : 'completed successfully.';
    subjectStr = status === 'in_progress' ? 'Job Started' : 'Job Completed';
    title = `Hi ${user.name}, you have marked the job for <strong>${booking.customer?.name || 'Customer'}</strong> as ${statusMsg}`;
    sendSmsFallback(user.phone, `Hi ${user.name}, you have marked Booking #${booking._id.toString().slice(-6).toUpperCase()} for ${booking.customer?.name || 'Customer'} as ${status === 'in_progress' ? 'started' : 'completed'}.`);
  }
  
  return sendEmail({
    to: user.email,
    subject: `FixIt Booking Update: ${subjectStr} (#${booking._id.toString().slice(-6).toUpperCase()})`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 12px;">Booking ${subjectStr}</h2>
        <p style="color:#555;line-height:1.7;">${title}</p>
        <div style="background:#f9f9f9;padding:16px;border-radius:8px;margin-bottom:20px;">
          <p style="margin:4px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
          <p style="margin:4px 0;"><strong>Service:</strong> ${booking.subService || booking.service}</p>
          <p style="margin:4px 0;"><strong>Location:</strong> ${booking.address}</p>
        </div>
        <p style="color:#aaa;font-size:13px;margin-top:24px;">Thank you for using FixIt!</p>
      </div>
    `,
  });
};

// Booking Confirmation Email
const sendBookingConfirmationEmail = async (user, booking) => {
  sendSmsFallback(user.phone, `Hi ${user.name}, your booking request for ${booking.subService || booking.service} on ${new Date(booking.scheduledAt).toLocaleString()} has been received.`);
  return sendEmail({
    to: user.email,
    subject: `FixIt: Booking Confirmation (#${booking._id.toString().slice(-6).toUpperCase()})`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 12px;">Booking Received</h2>
        <p style="color:#555;line-height:1.7;">Hi ${user.name}, your booking request for <strong>${booking.subService || booking.service}</strong> has been received and sent to the provider. We will notify you once they accept.</p>
        <div style="background:#f9f9f9;padding:16px;border-radius:8px;margin-bottom:20px;">
          <p style="margin:4px 0;"><strong>Date:</strong> ${new Date(booking.scheduledAt).toLocaleString()}</p>
          <p style="margin:4px 0;"><strong>Location:</strong> ${booking.address}</p>
        </div>
        <p style="color:#aaa;font-size:13px;">Thank you for using FixIt!</p>
      </div>
    `,
  });
};

// Provider Invitation Email
const sendProviderInvitationEmail = async (providerUser, booking) => {
  sendSmsFallback(providerUser.phone, `Hi ${providerUser.name}, you have a new job request for ${booking.subService || booking.service} (Est. Earn: ₹${booking.amount}). Log in to your dashboard to accept.`);
  return sendEmail({
    to: providerUser.email,
    subject: `FixIt: New Job Request! (#${booking._id.toString().slice(-6).toUpperCase()})`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 4px;">New Job Opportunity 💼</h2>
        <p style="color:#555;line-height:1.7;margin:0 0 16px;">Hi ${providerUser.name}, you have a new job request for <strong>${booking.subService || booking.service}</strong>. Please log in to your dashboard to accept or reject.</p>
        <div style="background:#f9f9f9;padding:16px;border-radius:8px;margin-bottom:16px;">
          <p style="margin:4px 0;font-size:13px;color:#888;">JOB DETAILS</p>
          <p style="margin:6px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
          <p style="margin:4px 0;"><strong>Service:</strong> ${booking.subService || booking.service}</p>
          <p style="margin:4px 0;"><strong>Date & Time:</strong> ${new Date(booking.scheduledAt).toLocaleString()}</p>
          <p style="margin:4px 0;"><strong>Est. Hours:</strong> ${booking.hours || 1} hr${(booking.hours || 1) > 1 ? 's' : ''}</p>
          <p style="margin:4px 0;"><strong>Location:</strong> ${booking.address}</p>
        </div>
        <div style="background:#E3F2FD;padding:16px;border-radius:8px;margin-bottom:16px;">
          <p style="margin:4px 0;font-size:13px;color:#888;">CUSTOMER DETAILS</p>
          <p style="margin:6px 0;"><strong>Name:</strong> ${booking.customer?.name || 'N/A'}</p>
          <p style="margin:4px 0;"><strong>Phone:</strong> ${booking.customer?.phone || 'Not provided'}</p>
        </div>
        <div style="background:#E8F5E9;padding:12px 16px;border-radius:8px;margin-bottom:20px;">
          <p style="margin:0;font-size:18px;color:#1B5E20;font-weight:900;">Earnable Amount: &#8377;${booking.amount}</p>
        </div>
        <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/provider/dashboard" style="display:inline-block;margin:4px 0;padding:14px 28px;background:#FF4500;color:#fff;text-decoration:none;border-radius:100px;font-weight:700;font-size:15px;">Go to Dashboard &rarr;</a>
      </div>
    `,
  });
};

// Job Accepted Email
const sendJobAcceptedEmail = async (user, booking, otp) => {
  sendSmsFallback(user.phone, `Hi ${user.name}, your provider ${booking.provider?.user?.name || 'Provider'} accepted your job! Share this Start OTP when they arrive: ${otp}`);
  return sendEmail({
    to: user.email,
    subject: `FixIt: Your Job was Accepted! (#${booking._id.toString().slice(-6).toUpperCase()})`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 4px;">Your Job is Confirmed! ✅</h2>
        <p style="color:#555;line-height:1.7;margin:0 0 16px;">Hi ${user.name}, your provider <strong>${booking.provider?.user?.name || 'Provider'}</strong> has accepted the job and is on their way!</p>
        <div style="background:#f9f9f9;padding:16px;border-radius:8px;margin-bottom:16px;">
          <p style="margin:4px 0;font-size:13px;color:#888;">JOB DETAILS</p>
          <p style="margin:6px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
          <p style="margin:4px 0;"><strong>Service:</strong> ${booking.subService || booking.service}</p>
          <p style="margin:4px 0;"><strong>Date & Time:</strong> ${new Date(booking.scheduledAt).toLocaleString()}</p>
          <p style="margin:4px 0;"><strong>Location:</strong> ${booking.address}</p>
        </div>
        <div style="background:#E3F2FD;padding:16px;border-radius:8px;margin-bottom:16px;">
          <p style="margin:4px 0;font-size:13px;color:#888;">PROVIDER CONTACT</p>
          <p style="margin:6px 0;"><strong>Name:</strong> ${booking.provider?.user?.name || 'N/A'}</p>
          <p style="margin:4px 0;"><strong>Phone:</strong> ${booking.provider?.user?.phone || 'Not available'}</p>
        </div>
        <div style="background:#fff5f2;padding:16px;border-radius:8px;border:1px solid #FF4500;margin:0;">
          <p style="margin:0 0 8px;font-size:14px;color:#555;">Share this <strong>Start OTP</strong> with your provider when they arrive:</p>
          <div style="font-size:36px;font-weight:900;letter-spacing:6px;color:#FF4500;text-align:center;">${otp}</div>
          <p style="margin:8px 0 0;font-size:12px;color:#aaa;text-align:center;">Do not share this OTP before the provider arrives at your location.</p>
        </div>
      </div>
    `,
  });
};

// OTP Email (For Completion)
const sendOtpEmail = async (user, otp, type, booking) => {
  const typeText = type === 'end' ? 'complete' : 'start';
  sendSmsFallback(user.phone, `Hi ${user.name}, your OTP to ${typeText} Booking #${booking._id.toString().slice(-6).toUpperCase()} is: ${otp}`);
  return sendEmail({
    to: user.email,
    subject: `FixIt: OTP to ${typeText} job (#${booking._id.toString().slice(-6).toUpperCase()})`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 12px;">Job Verification OTP</h2>
        <p style="color:#555;line-height:1.7;">Hi ${user.name}, your provider has requested to ${typeText} the job.</p>
        <div style="background:#f9f9f9;padding:16px;border-radius:8px;margin-bottom:20px;">
          <p style="margin:4px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
          <p style="margin:4px 0;"><strong>Service:</strong> ${booking.subService || booking.service}</p>
        </div>
        <div style="background:#fff5f2;padding:16px;border-radius:8px;border:1px solid #FF4500;margin:20px 0;">
          <p style="margin:0;font-size:14px;color:#555;">Please provide this OTP to the provider:</p>
          <div style="font-size:32px;font-weight:900;letter-spacing:4px;color:#FF4500;margin-top:8px;text-align:center;">${otp}</div>
        </div>
      </div>
    `,
  });
};

// Provider Earnings Email
const sendProviderEarningsEmail = async (providerUser, booking) => {
  sendSmsFallback(providerUser.phone, `Hi ${providerUser.name}, earnings of ₹${booking.amount} for Booking #${booking._id.toString().slice(-6).toUpperCase()} have been released to your dashboard!`);
  return sendEmail({
    to: providerUser.email,
    subject: `FixIt: Earnings Released (#${booking._id.toString().slice(-6).toUpperCase()})`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 12px;">Job Completed Successfully 🎉</h2>
        <p style="color:#555;line-height:1.7;">Hi ${providerUser.name}, you have successfully completed the job for <strong>${booking.customer?.name || 'Customer'}</strong>!</p>
        <div style="background:#E8F5E9;padding:16px;border-radius:8px;border:1px solid #2E7D32;margin:20px 0;">
          <p style="margin:4px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
          <p style="margin:4px 0;"><strong>Service:</strong> ${booking.subService || booking.service}</p>
          <hr style="border:0;border-top:1px solid #A5D6A7;margin:12px 0;"/>
          <p style="margin:4px 0;font-size:20px;color:#1B5E20;font-weight:900;">Amount Earned: &#8377;${booking.amount}</p>
        </div>
        <p style="color:#555;font-size:13px;">This amount has been added to your total earnings on the dashboard.</p>
      </div>
    `,
  });
};

// Refund Email
const sendRefundEmail = async (user, booking) => {
  const totalAmount = booking.finalPaidAmount || booking.amountToReceive || ((booking.amount || 0) + (booking.platformFee || 0));
  sendSmsFallback(user.phone, `Hi ${user.name}, your booking has been refunded. A total refund of ₹${totalAmount} has been initiated.`);
  return sendEmail({
    to: user.email,
    subject: `FixIt: Refund Initiated (#${booking._id.toString().slice(-6).toUpperCase()})`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;background:#fff;border-radius:16px;border:1px solid #eee;">
        <div style="font-size:28px;font-weight:900;margin-bottom:8px;">Fix<span style="color:#FF4500">It</span></div>
        <h2 style="font-size:22px;margin:0 0 12px;color:#C62828;">Refund Initiated</h2>
        <p style="color:#555;line-height:1.7;">Hi ${user.name}, your booking was <strong>${booking.status}</strong>. A full refund has been initiated back to your original payment method.</p>
        <div style="background:#FFEBEE;padding:16px;border-radius:8px;border:1px solid #EF9A9A;margin:20px 0;">
          <p style="margin:4px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
          <p style="margin:4px 0;"><strong>Service:</strong> ${booking.subService || booking.service}</p>
          <hr style="border:0;border-top:1px solid #EF9A9A;margin:12px 0;"/>
          <p style="margin:4px 0;"><strong>Base Amount:</strong> &#8377;${booking.amount}</p>
          <p style="margin:4px 0;"><strong>Other Fees (5%):</strong> &#8377;${booking.platformFee || 0}</p>
          <p style="margin:4px 0;"><strong>Payment Processing Fee:</strong> &#8377;${booking.paymentProcessingFee || 0}</p>
          <p style="margin:4px 0;font-size:18px;color:#C62828;font-weight:900;">Total Refund: &#8377;${totalAmount}</p>
        </div>
        <p style="color:#888;font-size:13px;">Please allow 3-5 business days for the funds to reflect in your bank account.</p>
      </div>
    `,
  });
};

const ADMIN_NOTIFICATION_EMAIL = 'nagabhooshan41@gmail.com';

const sendAdminProviderCreatedNotification = async (providerUser, providerDetails) => {
  return sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `🚨 FixIt Admin Alert: New Provider Registered (${providerUser.name})`,
    html: `
      <div style="font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;max-width:600px;margin:auto;padding:32px;background:#ffffff;border-radius:24px;border:1px solid #eef2f5;box-shadow:0 10px 30px rgba(0,0,0,0.03);">
        <div style="background: linear-gradient(135deg, #FF4500, #E03D00); padding: 24px; border-radius: 18px 18px 0 0; text-align: center; color: #fff;">
          <div style="font-size:32px;font-weight:900;letter-spacing:-1px;font-family:sans-serif;">Fix<span style="color:#FFF">It</span> Pro</div>
          <div style="font-size:14px;opacity:0.9;margin-top:4px;font-weight:600;font-family:sans-serif;">ADMIN ALERT: NEW PROVIDER REGISTERED</div>
        </div>
        <div style="padding: 24px 0;">
          <h2 style="font-size:22px;color:#0d0d0d;margin:0 0 16px;font-family:sans-serif;">Hello Admin,</h2>
          <p style="color:#555555;font-size:15px;line-height:1.7;margin:0 0 24px;font-family:sans-serif;">A new service provider has registered on the FixIt platform. Below are the provider details:</p>
          
          <div style="background:#f8fafc;border-radius:16px;padding:24px;margin-bottom:24px;border:1px solid #edf2f7;">
            <table style="width:100%;border-collapse:collapse;font-size:14px;color:#4a5568;font-family:sans-serif;">
              <tr>
                <td style="padding:8px 0;font-weight:600;width:120px;color:#2d3748;">Name</td>
                <td style="padding:8px 0;color:#1a202c;">${providerUser.name}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Email</td>
                <td style="padding:8px 0;color:#1a202c;"><a href="mailto:${providerUser.email}" style="color:#1565C0;text-decoration:none;">${providerUser.email}</a></td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Phone</td>
                <td style="padding:8px 0;color:#1a202c;">${providerUser.phone || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Experience</td>
                <td style="padding:8px 0;color:#1a202c;">${providerDetails.experience || 0} Years</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Bio</td>
                <td style="padding:8px 0;color:#1a202c;font-style:italic;">"${providerDetails.bio || 'No bio provided'}"</td>
              </tr>
            </table>
          </div>
          
          <div style="text-align:center;">
            <a href="http://localhost:3000/admin" style="display:inline-block;padding:14px 32px;background:#0d0d0d;color:#fff;text-decoration:none;border-radius:100px;font-weight:700;font-size:15px;box-shadow:0 4px 12px rgba(0,0,0,0.15);font-family:sans-serif;">
              Open Admin Dashboard →
            </a>
          </div>
        </div>
        <div style="border-top:1px solid #edf2f7;padding-top:16px;text-align:center;color:#a0aec0;font-size:12px;font-family:sans-serif;">
          This is an automated system notification.
        </div>
      </div>
    `,
  });
};

const sendAdminTransactionNotification = async (booking) => {
  return sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `💰 FixIt Admin Alert: New Transaction Verified (₹${booking.finalPaidAmount || booking.tokenPaidAmount})`,
    html: `
      <div style="font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;max-width:600px;margin:auto;padding:32px;background:#ffffff;border-radius:24px;border:1px solid #eef2f5;box-shadow:0 10px 30px rgba(0,0,0,0.03);">
        <div style="background: linear-gradient(135deg, #2e7d32, #1b5e20); padding: 24px; border-radius: 18px 18px 0 0; text-align: center; color: #fff;">
          <div style="font-size:32px;font-weight:900;letter-spacing:-1px;font-family:sans-serif;">Fix<span style="color:#FFF">It</span> Payments</div>
          <div style="font-size:14px;opacity:0.9;margin-top:4px;font-weight:600;font-family:sans-serif;">ADMIN ALERT: NEW TRANSACTION SECURED</div>
        </div>
        <div style="padding: 24px 0;">
          <h2 style="font-size:22px;color:#0d0d0d;margin:0 0 16px;font-family:sans-serif;">Hello Admin,</h2>
          <p style="color:#555555;font-size:15px;line-height:1.7;margin:0 0 24px;font-family:sans-serif;">A payment transaction has been processed successfully. Below are the complete transaction details:</p>
          
          <div style="background:#f8fafc;border-radius:16px;padding:24px;margin-bottom:24px;border:1px solid #edf2f7;">
            <table style="width:100%;border-collapse:collapse;font-size:14px;color:#4a5568;font-family:sans-serif;">
              <tr>
                <td style="padding:8px 0;font-weight:600;width:160px;color:#2d3748;">Booking ID</td>
                <td style="padding:8px 0;color:#1a202c;font-family:monospace;font-size:13px;">${booking._id}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Razorpay Order ID</td>
                <td style="padding:8px 0;color:#1a202c;font-family:monospace;font-size:13px;">${booking.razorpayOrderId}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Razorpay Payment ID</td>
                <td style="padding:8px 0;color:#1a202c;font-family:monospace;font-size:13px;">${booking.razorpayPaymentId}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Customer</td>
                <td style="padding:8px 0;color:#1a202c;">${booking.customer?.name} (${booking.customer?.email})</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Provider</td>
                <td style="padding:8px 0;color:#1a202c;">${booking.provider?.user?.name || 'N/A'} (${booking.provider?.user?.email || 'N/A'})</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Service Type</td>
                <td style="padding:8px 0;color:#1a202c;text-transform:capitalize;">${booking.subService || booking.service}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Payment Mode</td>
                <td style="padding:8px 0;color:#1a202c;text-transform:capitalize;">${booking.paymentMode}</td>
              </tr>
              <tr>
                <td colspan="2" style="padding:12px 0 4px 0;"><hr style="border:0;border-top:1px solid #edf2f7;"/></td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Base Amount</td>
                <td style="padding:8px 0;color:#1a202c;font-weight:600;">₹${booking.amount}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Other Fees (5%)</td>
                <td style="padding:8px 0;color:#1a202c;font-weight:600;">₹${booking.platformFee}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Processing Fee</td>
                <td style="padding:8px 0;color:#1a202c;font-weight:600;">₹${booking.paymentProcessingFee || 0}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:900;color:#1b5e20;font-size:16px;">Total Paid</td>
                <td style="padding:8px 0;color:#1b5e20;font-weight:900;font-size:16px;">₹${booking.finalPaidAmount || booking.tokenPaidAmount}</td>
              </tr>
            </table>
          </div>
        </div>
        <div style="border-top:1px solid #edf2f7;padding-top:16px;text-align:center;color:#a0aec0;font-size:12px;font-family:sans-serif;">
          This is an automated transaction notification.
        </div>
      </div>
    `,
  });
};

const sendAdminSupportContactEmail = async ({ name, email, subject, message }) => {
  return sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `✉️ FixIt Customer Support: [${subject}] from ${name}`,
    html: `
      <div style="font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;max-width:600px;margin:auto;padding:32px;background:#ffffff;border-radius:24px;border:1px solid #eef2f5;box-shadow:0 10px 30px rgba(0,0,0,0.03);">
        <div style="background: linear-gradient(135deg, #1565C0, #0D47A1); padding: 24px; border-radius: 18px 18px 0 0; text-align: center; color: #fff;">
          <div style="font-size:32px;font-weight:900;letter-spacing:-1px;font-family:sans-serif;">Fix<span style="color:#FFF">It</span> Support</div>
          <div style="font-size:14px;opacity:0.9;margin-top:4px;font-weight:600;font-family:sans-serif;">NEW CUSTOMER SUPPORT INQUIRY</div>
        </div>
        <div style="padding: 24px 0;">
          <h2 style="font-size:22px;color:#0d0d0d;margin:0 0 16px;font-family:sans-serif;">Hello Admin,</h2>
          <p style="color:#555555;font-size:15px;line-height:1.7;margin:0 0 24px;font-family:sans-serif;">A user has submitted a contact request via the Help & Support page. Below is the message details:</p>
          
          <div style="background:#f8fafc;border-radius:16px;padding:24px;margin-bottom:24px;border:1px solid #edf2f7;">
            <table style="width:100%;border-collapse:collapse;font-size:14px;color:#4a5568;font-family:sans-serif;">
              <tr>
                <td style="padding:8px 0;font-weight:600;width:120px;color:#2d3748;">Sender Name</td>
                <td style="padding:8px 0;color:#1a202c;font-weight:700;">${name}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Sender Email</td>
                <td style="padding:8px 0;color:#1a202c;"><a href="mailto:${email}" style="color:#1565C0;text-decoration:none;">${email}</a></td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-weight:600;color:#2d3748;">Subject</td>
                <td style="padding:8px 0;color:#1a202c;font-weight:700;">${subject}</td>
              </tr>
            </table>
            <div style="margin-top:16px;padding-top:16px;border-top:1px solid #edf2f7;color:#2d3748;line-height:1.6;font-size:14px;white-space:pre-wrap;background:#fff;border-radius:8px;padding:12px;border:1px solid #e2e8f0;font-family:sans-serif;">
              <strong>Message Content:</strong><br/><br/>
              ${message}
            </div>
          </div>
          
          <div style="text-align:center;">
            <a href="mailto:${email}?subject=RE: ${encodeURIComponent(subject)}" style="display:inline-block;padding:14px 32px;background:#FF4500;color:#fff;text-decoration:none;border-radius:100px;font-weight:700;font-size:15px;box-shadow:0 4px 12px rgba(255,69,0,0.25);font-family:sans-serif;">
              Reply to Customer
            </a>
          </div>
        </div>
      </div>
    `,
  });
};

module.exports = { 
  sendEmail, sendVerificationEmail, sendPasswordResetEmail, sendInvoiceEmail, 
  sendStatusUpdateEmail, sendBookingConfirmationEmail, sendProviderInvitationEmail, 
  sendJobAcceptedEmail, sendOtpEmail, sendProviderEarningsEmail, sendRefundEmail,
  sendAdminProviderCreatedNotification, sendAdminTransactionNotification, sendAdminSupportContactEmail
};
