export const PLATFORM_FEE_RATE = 0.05;
export const RAZORPAY_EFFECTIVE_RATE = 0.0236;

export const roundMoney = (value = 0) =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

export const formatMoney = (value = 0) =>
  `₹${roundMoney(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const calculateBookingPricing = (baseAmount, paymentMode = 'upfront') => {
  const amount = roundMoney(baseAmount);
  const platformFee = roundMoney(amount * PLATFORM_FEE_RATE);
  const amountToReceive = roundMoney(amount + platformFee);
  
  // Total payable amount (with upfront processing fee applied) is identical for all modes
  const totalPayable = roundMoney(amountToReceive / (1 - RAZORPAY_EFFECTIVE_RATE));
  const totalProcessingFee = roundMoney(totalPayable - amountToReceive);

  let finalPaidAmount = 0;
  let paymentProcessingFee = 0;
  let balanceDue = 0;

  if (paymentMode === 'upfront') {
    finalPaidAmount = totalPayable;
    paymentProcessingFee = totalProcessingFee;
    balanceDue = 0;
  } else if (paymentMode === 'token_deposit') {
    // 15% deposit of the total payable
    finalPaidAmount = roundMoney(totalPayable * 0.15);
    balanceDue = roundMoney(totalPayable - finalPaidAmount);
    paymentProcessingFee = roundMoney(totalProcessingFee * 0.15);
  } else {
    // post_service (Cash on Delivery)
    finalPaidAmount = totalPayable;
    paymentProcessingFee = totalProcessingFee;
    balanceDue = totalPayable;
  }

  return {
    amount,
    platformFee,
    amountToReceive,
    paymentProcessingFee,
    finalPaidAmount,
    balanceDue,
  };
};
