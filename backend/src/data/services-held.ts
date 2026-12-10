/**
 * Service records GovPath is holding back for now (December 2026).
 *
 * The chatbot answers only the records in services.ts, which follow the team's
 * "Iloilo RAG Chatbot – 15 Core Service Records" (5 Dec 2026). These were left out
 * there because their fees, sources or processing times are not yet confirmed.
 * Nothing imports this file; to bring a record back, move it into SERVICES and
 * take its topic out of OUT_OF_SCOPE_TOPICS in lib/retrieval.ts.
 */
import type { Service } from "./types.js";

export const HELD_SERVICES: Service[] = [
  {
    id: "iloilo-ctc-individual",
    title: "Community Tax Certificate (Cedula) for Individuals",
    shortTitle: "Cedula (CTC)",
    category: "business",
    officeId: "iloilo-city-treasurer",
    officeLabel: "Iloilo City Treasurer's Office or authorized issuance/payment location",
    link: null,
    requirements: [
      { label: "Valid government-issued ID", level: "Conditional" },
      { label: "Income, business, or property information used for assessment", level: "Conditional" },
    ],
    steps: [
      "Go to the City Treasurer's Office or authorized issuance/payment location.",
      "Present identification and provide information needed for assessment.",
      "Pay the assessed community tax and applicable charges.",
      "Receive the Community Tax Certificate.",
    ],
    processing: {
      kind: "supplied",
      counter: "5–20 minutes for walk-in encoding and payment",
      release: "Same day, issued upon payment",
    },
    fees: [
      {
        label: "Base community tax for taxable individuals",
        amount: "₱5",
        tag: "Supplied",
        note: "Supplied rule: ₱1 per ₱1,000 of applicable income. Confirm the assessment and late charges with the Treasurer.",
      },
    ],
    feesNeedConfirmation: true,
    headline: { fee: "₱5 + ₱1 per ₱1,000", time: "Same day" },
    sources: [
      { title: "Services under the Office of the City Treasurer", status: "office-only", checked: "2026-11-27" },
      { title: "Iloilo City Tax Ordinance", status: "to-check", checked: "2026-11-27" },
    ],
    toVerify: [
      "Verify CTC rates, exemptions, late-payment charges, issuing locations, and processing time from the current revenue code and Citizen's Charter.",
    ],
    keywords: [
      "cedula", "sedula", "community tax", "community tax certificate", "ctc", "residence certificate",
      "buwis", "tax certificate", "treasurer", "tesorero", "buhis", "bayad sang buhis",
    ],
  },
  {
    id: "iloilo-business-permit-renewal",
    title: "Iloilo City Business Permit Renewal",
    shortTitle: "Business permit renewal",
    category: "business",
    officeId: "iloilo-bpld",
    officeLabel: "Iloilo City Business Permits and Licensing Division (BPLD)",
    link: "https://iloilocity.gov.ph/business-permit/",
    requirements: [
      { label: "Declaration of Gross Receipts", level: "Mandatory" },
      { label: "Barangay business clearance", level: "Mandatory" },
      { label: "Prior year's Fire Safety Inspection Certificate", level: "Mandatory" },
      { label: "Prior year's Business Tax Receipt", level: "Mandatory" },
      { label: "Prior year's fourth-quarter Real Property Tax receipt", level: "Mandatory" },
      { label: "Other regulatory requirements", level: "Conditional" },
    ],
    steps: [
      "Open the city's online permit portal and choose Renewal.",
      "Find the existing business using its Business Identification Number (BIN).",
      "Enter the tax year and prior-year sales or receipts for each line of business. Select the applicable barangay clearance option.",
      "Upload the documents requested by the portal and submit the application.",
      "Follow the city's instructions for assessment, payment, and permit release.",
    ],
    processing: {
      kind: "supplied",
      counter: "Under 1 hour to 4 hours for online eLGU verification or a BOSS walk-in",
      release: "Same day to 1 day. Allow 2–5 working days if still securing fresh barangay clearance and BFP FSIC.",
    },
    fees: [
      {
        label: "Business tax and regulatory charges",
        amount: null,
        tag: "Variable",
        note: "Assessed based on prior-year gross receipts and business classification. Request the city's itemized assessment.",
      },
      {
        label: "Late-payment limits",
        amount: null,
        tag: "Statutory limits",
        note: "RA 7160 allows up to 25% surcharge and up to 2% monthly interest, capped at 36 months. Confirm the local rates.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "Based on gross receipts", time: "Same day to 1 day" },
    sources: [
      { title: "Securing a Business Permit", status: "verified", checked: "2026-11-27" },
      { title: "Business Permit Information Portal", status: "verified", checked: null },
    ],
    toVerify: [
      "Confirm the city's deadline and local fees. Default local-tax dates: January 20, or the 20th of January, April, July and October for quarterly payments.",
      "Upload PDF or JPG files up to 10 MB. Confirm the renewal counter and requirements for your line of business.",
    ],
    keywords: [
      "renew", "renewal", "i-renew", "irenew", "pag-renew", "magrenew", "mag-renew", "business permit renewal",
      "renew business permit", "bin", "gross receipts", "elgu", "renew permit", "negosyo", "business permit",
    ],
  },
  {
    id: "dti-business-name-registration-sole-proprietor",
    title: "DTI Business Name Registration for Sole Proprietors",
    shortTitle: "DTI business name",
    category: "business",
    officeId: "dti-iloilo",
    officeLabel: "Department of Trade and Industry",
    link: "https://bnrs.dti.gov.ph/",
    requirements: [
      { label: "Proposed business name", level: "Mandatory" },
      { label: "Applicant and business information", level: "Mandatory" },
      { label: "Valid government-issued ID", level: "Conditional" },
      { label: "Business address and scope of business activity", level: "Conditional" },
    ],
    steps: [
      "Access DTI's Business Name Registration System.",
      "Search and reserve the proposed business name.",
      "Complete the sole-proprietor and business information.",
      "Pay the applicable registration fee through an authorized channel.",
      "Download or receive the Certificate of Business Name Registration.",
    ],
    processing: {
      kind: "supplied",
      counter: "10–20 minutes for online BNRS encoding",
      release: "Same day. The certificate may be downloadable within minutes to a few hours after payment confirmation.",
    },
    fees: [
      { label: "Barangay scope", amount: "₱230", tag: "Supplied" },
      { label: "City / Municipality scope", amount: "₱530", tag: "Supplied" },
      { label: "Regional scope", amount: "₱1,030", tag: "Supplied" },
      { label: "National scope", amount: "₱2,030", tag: "Supplied", note: "DTI's fee FAQ lists ₱200, ₱500, ₱1,000 and ₱2,000 by scope plus a separate ₱30 documentary stamp tax; these amounts add them. Registration is valid five years. A late renewal adds a 50% surcharge." },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱230–₱2,030", time: "Same day" },
    sources: [{ title: "Business Name Registration System FAQ", status: "verified", checked: "2026-12-06" }],
    toVerify: [
      "DTI's own FAQ confirms the fees, the five-year validity and the form plus valid ID. Still to verify: the processing time, which DTI's pages do not state.",
    ],
    keywords: [
      "dti", "business name", "register business name", "sole proprietor", "sole proprietorship", "bnrs",
      "pangalan ng negosyo", "ngalan sang negosyo", "ngalan", "pangalan", "trade name",
    ],
  },
  {
    id: "philhealth-membership-registration",
    title: "PhilHealth Membership Registration",
    shortTitle: "PhilHealth registration",
    category: "social",
    officeId: "philhealth-iloilo",
    officeLabel: "Philippine Health Insurance Corporation (PhilHealth)",
    link: "https://www.philhealth.gov.ph/",
    requirements: [
      { label: "PhilHealth Membership Registration Form", level: "Mandatory" },
      { label: "Valid government-issued ID", level: "Conditional" },
      { label: "Proof of relationship for dependents", level: "Conditional" },
      { label: "Employment or income documentation", level: "Conditional" },
    ],
    steps: [
      "Determine the correct membership category.",
      "Complete the PhilHealth Membership Registration Form.",
      "Submit the form and supporting documents online or at a PhilHealth office.",
      "Pay the applicable contribution, if applicable.",
      "Receive the PhilHealth Identification Number or membership confirmation.",
    ],
    processing: {
      kind: "supplied",
      counter: "About 1 hour 50 minutes walk-in with queue time. Active processing is about 15 minutes for up to five forms.",
      release: "Same day for walk-in PIN and MDR issuance. 1–3 working days for online confirmation by email.",
    },
    fees: [
      {
        label: "Monthly contribution",
        amount: "₱500–5,000",
        tag: "Supplied",
        note: "PhilHealth's own contribution table gives 5% of a monthly income of ₱10,000–₱100,000, which is ₱500–₱5,000 a month, for 2024–2025. It shows no later year, so check the current rate. Actual contributions depend on membership category and income.",
      },
    ],
    feesNeedConfirmation: true,
    headline: { fee: "₱500–5,000 / month", time: "Same day" },
    sources: [{ title: "Official PhilHealth website", status: "to-check", checked: "2026-12-06" }],
    toVerify: [
      "PhilHealth's contribution table (2024–2025) and its PMRF registration form are confirmed. Still to verify: the current-year contribution rate, the documents for self-paying members, the Iloilo City office address, and the processing time (PhilHealth's pages give none).",
    ],
    keywords: [
      "philhealth", "phil health", "pin", "philhealth number", "register", "registration", "membership", "member",
      "mag-member", "miyembro", "health insurance", "pmrf", "magparehistro", "magparehistro",
      "magpa-miyembro sang philhealth", "seguro sa panglawas",
    ],
  },
  {
    id: "philhealth-member-data-update",
    title: "PhilHealth Member Data Update",
    shortTitle: "PhilHealth data update",
    category: "social",
    officeId: "philhealth-iloilo",
    officeLabel: "Philippine Health Insurance Corporation (PhilHealth)",
    link: "https://www.philhealth.gov.ph/",
    requirements: [
      { label: "PhilHealth Member Registration / Update Form", level: "Mandatory" },
      { label: "Valid government-issued ID", level: "Conditional" },
      { label: "Supporting document for the change", level: "Conditional" },
    ],
    steps: [
      "Identify the information to update.",
      "Complete the applicable PhilHealth update form.",
      "Submit the form and supporting documents.",
      "Receive confirmation of the updated membership record.",
    ],
    processing: {
      kind: "supplied",
      counter: "15–45 minutes for counter submission or online filing",
      release: "1–3 weeks to appear in the system",
      note: "About one week for simple address or contact changes. Allow 1–3 weeks for civil status or name corrections that require verification.",
    },
    fees: [{ label: "Member data update", amount: "₱0", tag: "Supplied", note: "Any contributions due are separate." }],
    feesNeedConfirmation: true,
    headline: { fee: "Free", time: "1–3 weeks" },
    sources: [{ title: "Official PhilHealth website", status: "to-check", checked: "2026-12-06" }],
    toVerify: [
      "PhilHealth's amendment page confirms the update uses the same PMRF form, ticked FOR UPDATING. Still to verify: accepted changes, documents, whether any fee applies, the Iloilo City office, and the processing time (PhilHealth's pages give none).",
    ],
    keywords: [
      "philhealth", "update", "update record", "mdr", "member data record", "change status", "civil status",
      "correction", "name correction", "address change", "dependents", "add dependent", "baguhin", "ilisan", "palit",
      "married", "kasal",
    ],
  },
  {
    id: "sss-umid-card-service",
    title: "SSS UMID Card Service",
    shortTitle: "SSS UMID card",
    category: "social",
    officeId: "sss-iloilo",
    officeLabel: "Social Security System (SSS)",
    link: "https://www.sss.gov.ph/",
    requirements: [
      { label: "SSS number", level: "Mandatory", related: "sss-membership-registration" },
      { label: "Valid government-issued ID", level: "Conditional" },
      { label: "Supporting documents for correction or replacement", level: "Conditional" },
    ],
    steps: [
      "Confirm SSS membership and eligibility.",
      "Submit the UMID application or replacement request.",
      "Provide the required identification and supporting documents.",
      "Complete biometrics or photo capture, if required.",
      "Follow SSS instructions for card release or delivery.",
    ],
    processing: {
      kind: "supplied",
      counter: "15–30 minutes for online My.SSS verification and bank selection or branch biometrics",
      release: "After partner bank approval: 15 working days in Metro Manila or 20 working days outside Metro Manila, including Iloilo City. Replacement: 15–30 working days.",
    },
    fees: [
      { label: "First issuance", amount: "₱0", tag: "Supplied", note: "The agency now issues the MySSS Card, which its website says replaces the old UMID card. Its 2026 Citizen's Charter lists no fee for applying online; the partner bank may charge its own fees." },
      { label: "Replacement", amount: "₱200", tag: "Supplied", note: "Not found in the 2026 Citizen's Charter. Confirm before paying." },
      { label: "Delivery", amount: "₱0", tag: "Supplied", note: "Confirm current program availability and charges with SSS." },
    ],
    feesNeedConfirmation: true,
    headline: { fee: "Free (₱200 replacement)", time: "~20 working days" },
    sources: [{ title: "Official SSS website and 2026 Citizen's Charter", status: "to-check", checked: "2026-12-06" }],
    toVerify: [
      "The agency now describes the MySSS Card as replacing the UMID, applied for online with a National ID face check and a partner bank. Confirm whether a lost or damaged UMID can still be replaced, the replacement fee, the card timeline and the Iloilo City branch. The 15 and 20 working days published are for the MySSS Card.",
    ],
    keywords: [
      "umid", "umid card", "sss id", "sss card", "lost umid", "replace umid", "nawala", "nadula", "id card",
      "sss", "replacement", "card",
    ],
  },
  {
    id: "iloilo-barangay-clearance-personal",
    title: "Barangay Clearance for Personal Use",
    shortTitle: "Barangay clearance",
    category: "barangay",
    officeId: "barangay",
    officeLabel: "Barangay Hall of the applicant's barangay",
    link: null,
    requirements: [
      { label: "Valid government-issued ID", level: "Conditional" },
      { label: "Proof of residency", level: "Conditional" },
      { label: "Purpose-specific supporting document", level: "Conditional" },
    ],
    steps: [
      "Go to the barangay hall where the applicant resides.",
      "State the purpose of the clearance and present required documents.",
      "Complete the barangay application or logbook form, if used.",
      "Pay any assessed fee, if applicable.",
      "Claim the clearance on the date given by the barangay.",
    ],
    processing: { kind: "none" },
    fees: [{ label: "Barangay clearance fee", amount: null, tag: "Unverified" }],
    feesNeedConfirmation: false,
    headline: { fee: "Ask your barangay", time: "Not published" },
    sources: [
      { title: "Iloilo City Government — Iloilo City Government Services / Citizen's Charter", status: "to-check", checked: "2026-11-24" },
    ],
    toVerify: [
      "Locate and parse the current Iloilo City Citizen's Charter entry for barangay clearance.",
      "Confirm citywide fee, validity period, ID list, and processing time.",
      "Create separate records for individual barangays.",
    ],
    keywords: [
      "barangay clearance", "brgy clearance", "barangay", "brgy", "clearance", "personal use", "residency",
      "clearance sa barangay", "clearance ng barangay", "barangay hall", "kapitan", "nagaestar", "nagapuyo",
    ],
  },
];
