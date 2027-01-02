/*
 * Everything the customer reads on the tablet. Nepali comes first and each new
 * customer starts in it. Both languages have the same keys, with {name} placeholders,
 * so this can move into the app-wide translations when they arrive.
 */
export const KIOSK_COPY = {
  ne: {
    welcome: "स्वागत छ",
    welcomeHint: "सुरु गर्न तल छुनुहोस्",
    checkIn: "चेक इन",
    checkInHint: "सेवा छान्नुहोस् र पालो लिनुहोस्",
    checkOut: "भुक्तानी",
    checkOutHint: "सेवा सकियो? यहाँ छुनुहोस्",
    back: "पछाडि",
    next: "अगाडि",
    done: "भयो",
    tryAgain: "फेरि प्रयास गर्नुहोस्",
    step: "चरण {current} / {total}",
    pickServices: "आज के गर्ने?",
    pickServicesHint: "एक वा बढी सेवा छान्नुहोस्।",
    noServices: "अहिले कुनै सेवा छैन। काउन्टरमा सोध्नुहोस्।",
    total: "जम्मा",
    yourDetails: "तपाईंको नाम?",
    name: "नाम",
    phone: "मोबाइल नम्बर (नदिए पनि हुन्छ)",
    phoneHint: "तपाईंको आउने रेकर्ड राख्न मात्र प्रयोग हुन्छ।",
    nameMissing: "कृपया नाम लेख्नुहोस्।",
    phoneWrong: "९७ वा ९८ बाट सुरु हुने १० अङ्कको नम्बर लेख्नुहोस्।",
    takeTicket: "पालो लिनुहोस्",
    sending: "पठाउँदै…",
    checkedIn: "चेक इन भयो, {name}!",
    yourNumber: "तपाईंको पालो नम्बर",
    number: "{number}",
    aheadNone: "अब तपाईंको पालो हो।",
    aheadSome: "तपाईंभन्दा अगाडि {count} जना हुनुहुन्छ।",
    payLater: "सेवा सकिएपछि यही स्क्रिनबाट भुक्तानी गर्नुहोस्।",
    findYourself: "आफ्नो नाम छुनुहोस्",
    noVisits: "अहिले भुक्तानी गर्न बाँकी कोही छैन। काउन्टरमा सोध्नुहोस्।",
    loading: "खुल्दै छ…",
    thanks: "धन्यवाद, {name}!",
    addTip: "टिप दिने?",
    noTip: "टिप छैन",
    otherTip: "अर्को रकम",
    tip: "टिप",
    howToPay: "कसरी तिर्ने?",
    cash: "नगद",
    noMethods: "कृपया काउन्टरमा तिर्नुहोस्।",
    readyToPay: "{amount} तिर्न तयार",
    payAtCounter: "काउन्टरमा तिर्नुहोस्",
    payWith: "{method} बाट",
    staffKnows: "हामीले कर्मचारीलाई खबर गरिसक्यौं। नम्बर {number}।",
    moreTime: "अझै समय चाहिन्छ?",
    moreTimeHint: "नछोए स्क्रिन सुरुमा फर्किन्छ।",
    moreTimeYes: "हो, चाहिन्छ",
    errorOffline: "इन्टरनेट छैन। फेरि प्रयास गर्नुहोस् वा काउन्टरमा भन्नुहोस्।",
    errorFailed: "केही गडबड भयो। फेरि प्रयास गर्नुहोस् वा काउन्टरमा भन्नुहोस्।",
    errorMenuChanged: "सेवाहरू भर्खर फेरिए। कृपया फेरि छान्नुहोस्।",
    errorBusy: "आजको पालो सकियो। कृपया काउन्टरमा भन्नुहोस्।",
    errorVisitClosed: "यो भुक्तानी भइसकेको छ। कृपया काउन्टरमा सोध्नुहोस्।",
    setupTitle: "यो ट्याब्लेट जोड्नुहोस्",
    setupHint: "पसलको एपमा Settings → Kiosk खोलेर कोड बनाउनुहोस्, अनि यहाँ लेख्नुहोस्।",
    setupCode: "जोड्ने कोड",
    setupConnect: "जोड्नुहोस्",
    setupBadCode: "कोड मिलेन वा म्याद सकियो। नयाँ कोड बनाउनुहोस्।",
    setupNotInstalled: "पसलको डाटाबेसमा किओस्क अझै राखिएको छैन।",
    signedInTitle: "पहिले साइन आउट गर्नुहोस्",
    signedInHint:
      "यो ट्याब्लेटमा पसलको खाता खुला छ। ग्राहकले हिसाब हेर्न सक्ने भएकाले पहिले साइन आउट गर्नुहोस्।",
    signedInAction: "साइन आउट गरेर किओस्क खोल्नुहोस्",
    switchLanguage: "English",
  },
  en: {
    welcome: "Welcome",
    welcomeHint: "Touch below to start",
    checkIn: "Check in",
    checkInHint: "Pick your services and get a number",
    checkOut: "Pay",
    checkOutHint: "All done? Touch here",
    back: "Back",
    next: "Next",
    done: "Done",
    tryAgain: "Try again",
    step: "Step {current} of {total}",
    pickServices: "What are we doing today?",
    pickServicesHint: "Pick one or more services.",
    noServices: "There are no services right now. Please ask at the counter.",
    total: "Total",
    yourDetails: "What’s your name?",
    name: "Name",
    phone: "Mobile number (optional)",
    phoneHint: "Only used to keep a record of your visits.",
    nameMissing: "Please enter your name.",
    phoneWrong: "Enter a 10-digit number that starts with 97 or 98.",
    takeTicket: "Get my number",
    sending: "Sending…",
    checkedIn: "You’re checked in, {name}!",
    yourNumber: "Your number",
    number: "{number}",
    aheadNone: "You’re next.",
    aheadSome: "People ahead of you: {count}",
    payLater: "When you’re done, pay from this same screen.",
    findYourself: "Touch your name",
    noVisits: "No one is waiting to pay right now. Please ask at the counter.",
    loading: "Loading…",
    thanks: "Thank you, {name}!",
    addTip: "Add a tip?",
    noTip: "No tip",
    otherTip: "Other amount",
    tip: "Tip",
    howToPay: "How will you pay?",
    cash: "Cash",
    noMethods: "Please pay at the counter.",
    readyToPay: "Ready to pay {amount}",
    payAtCounter: "Please pay at the counter",
    payWith: "With {method}",
    staffKnows: "We’ve told the staff. You’re number {number}.",
    moreTime: "Need more time?",
    moreTimeHint: "Otherwise this goes back to the start.",
    moreTimeYes: "Yes, I do",
    errorOffline: "There’s no internet. Try again, or tell the counter.",
    errorFailed: "Something went wrong. Try again, or tell the counter.",
    errorMenuChanged: "The services just changed. Please pick again.",
    errorBusy: "No more numbers today. Please tell the counter.",
    errorVisitClosed: "This visit is already closed. Please ask at the counter.",
    setupTitle: "Connect this tablet",
    setupHint:
      "In the shop’s app, open Settings → Kiosk to make a code, then enter it here.",
    setupCode: "Connection code",
    setupConnect: "Connect",
    setupBadCode: "That code is wrong or has expired. Make a new one.",
    setupNotInstalled: "The kiosk hasn’t been added to the shop’s database yet.",
    signedInTitle: "Sign out first",
    signedInHint:
      "This tablet is signed in to the shop’s account, so customers could open your books. Sign out before you hand it over.",
    signedInAction: "Sign out and open the kiosk",
    switchLanguage: "नेपाली",
  },
} as const;

export type KioskLanguage = keyof typeof KIOSK_COPY;
export type KioskCopyKey = keyof (typeof KIOSK_COPY)["ne"];
export type KioskTranslate = (
  key: KioskCopyKey,
  values?: Record<string, string | number>,
) => string;

const NEPALI_DIGITS = "०१२३४५६७८९";

export function toNepaliDigits(text: string): string {
  return text.replace(/[0-9]/g, (digit) => NEPALI_DIGITS[Number(digit)] ?? digit);
}

/** A Nepali keyboard types ९८४१…; phone numbers and amounts are stored as 9841…. */
export function toAsciiDigits(text: string): string {
  return text.replace(/[०-९]/g, (digit) => String(NEPALI_DIGITS.indexOf(digit)));
}

export function kioskTranslator(language: KioskLanguage): KioskTranslate {
  return (key, values = {}) => {
    const text = KIOSK_COPY[language][key].replace(/\{(\w+)\}/g, (match, name) =>
      name in values ? String(values[name]) : match,
    );
    return language === "ne" ? toNepaliDigits(text) : text;
  };
}
