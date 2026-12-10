/**
 * GovPath service records — transcribed from the team's "Iloilo RAG Chatbot – 15 Core
 * Service Records" (Earl, 5 Dec 2026; key fields re-checked 5–10 Dec 2026).
 *
 * These 15 are the only services the chatbot answers. Records the team is holding back
 * live in services-held.ts and are refused as out of scope (lib/retrieval.ts).
 *
 * Every value here is shown to residents verbatim and cited. Nothing is invented: what the
 * records mark as unconfirmed goes in `toVerify` or a fee's tag, and travels to the UI.
 * Requirements starting "If …" apply only to some applicants; the checklist still asks for
 * every item, so a resident ticks those once they have them or know they don't apply.
 */
import type { Service } from "./types.js";

export const SERVICES: Service[] = [
  // ───────────────────────── Business ─────────────────────────
  {
    id: "iloilo-business-permit-new",
    title: "New Iloilo City Business Permit",
    shortTitle: "New business permit",
    category: "business",
    officeId: "iloilo-bpld",
    officeLabel: "Permits and Licensing Division, Office of the Mayor (BPLD)",
    link: "https://iloilocity.gov.ph/business-permit/",
    requirements: [
      { label: "Unified Application Form (UAF)", level: "Mandatory" },
      { label: "Barangay Clearance for Business, with a sketch of the location and a photo of the establishment", level: "Mandatory" },
      { label: "DTI, SEC or CDA registration", level: "Mandatory" },
      {
        label: "Proof of right over the property: title or tax declaration if owned; lease contract, agreement or owner's consent if not",
        level: "Mandatory",
      },
      { label: "If needed: Certificate of Occupancy or a valid Fire Safety Inspection Certificate", level: "Conditional" },
    ],
    steps: [
      "Submit the filled-out UAF and requirements at BPLD Window 1. The officer checks them and sets the joint inspection, normally the day after approval.",
      "Clearances and tax assessments are processed in the back room, then BPLD tells you to claim the Tax Order of Payment.",
      "Pay at the City Treasurer's cashier (Windows J to M).",
      "Claim the permit at BPLD Window 1.",
      "Within the application year, secure the post requirements: Environmental Clearance (City ENRO), Sanitary Permit (City Health Office), the CCTV Certificate of Compliance (released with the permit after the joint inspection) and, for water-using businesses, a Discharge Permit. Regulated businesses also need national-agency licenses, such as BSP, PCAB, FDA or PNP.",
    ],
    processing: {
      kind: "published",
      counter: "2 days 45 minutes in total, per the Citizen's Charter",
      note: "2 days after the joint inspection, 30 minutes at the cashier, 15 minutes to claim.",
    },
    fees: [
      {
        label: "Business taxes, fees and charges",
        amount: null,
        tag: "Variable",
        note: "Assessed per business from the city's approved schedule of taxes, fees and charges. BPLD issues a Tax Order of Payment, paid at the City Treasurer's cashier (Windows J to M). A new business pays quarterly in its first year and annually afterwards.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "Assessed by the city", time: "About 2 days" },
    sources: [
      { title: "Iloilo City Local Government Citizen's Charter 2025, Economic Services, pp. 13–19", status: "verified", checked: "2026-12-07" },
      { title: "Securing a Business Permit", status: "verified", checked: "2026-11-27" },
      { title: "Business Permit Information Portal", status: "verified", checked: "2026-11-27" },
    ],
    toVerify: [
      "The charter lists no fee amounts. Ask BPLD or the City Treasurer's Office for your assessment.",
      "The city's business-permit page (checked 5 Dec 2026) does not list the barangay clearance, and adds a gross-receipts declaration and CCTV (Regulation Ordinance 2023-085). Confirm the current list with BPLD.",
    ],
    keywords: [
      "business permit", "mayor's permit", "mayors permit", "new business", "open a business", "start a business",
      "negosyo", "bagong negosyo", "bag-o nga negosyo", "magbukas ng negosyo", "magbukas", "permit sa negosyo",
      "permit ng negosyo", "bpld", "new permit", "bago", "bag-o", "unified application form", "uaf",
      "tax order of payment", "store", "tindahan", "sari-sari",
    ],
  },

  // ───────────────────────── Civil registry ─────────────────────────
  {
    id: "psa-birth-certificate",
    title: "PSA Birth Certificate",
    shortTitle: "PSA birth certificate",
    category: "civil",
    officeId: "psa-iloilo",
    officeLabel: "PSA Serbilis / Census Serbilis Center",
    link: "https://www.psaserbilis.com.ph/",
    requirements: [
      { label: "Request details for the record", level: "Mandatory" },
      { label: "Valid ID or authorization", level: "Mandatory" },
      {
        label: "If a first-time jobseeker: barangay certification",
        level: "Conditional",
        related: "iloilo-barangay-certification-first-time-jobseeker",
      },
    ],
    steps: [
      "Choose PSA Serbilis online, an outlet, or a PSA civil-registry office. Walk-ins at an outlet need an appointment from appointment.psa.gov.ph, except Viewable Online requests paid at the outlet.",
      "Give the record details and ID or authorization.",
      "Pay the fee, unless the first-time-jobseeker waiver applies.",
      "Receive the viewable online copy, printed copy or delivery.",
    ],
    processing: {
      kind: "published",
      counter: "15 minutes at a Serbilis outlet after payment validation (PSA service standard)",
      note: "Online and delivery periods differ. Viewable online: within 1 hour, or up to 7 working days if manual verification is needed.",
    },
    fees: [
      { label: "Printed copy at a PSA Serbilis outlet", amount: "₱155", tag: "Fixed", note: "₱125 processing fee + ₱30 documentary stamp tax." },
      { label: "Viewable online birth certificate", amount: "₱130", tag: "Fixed" },
      {
        label: "Online request with door-to-door delivery",
        amount: "₱330",
        tag: "Fixed",
        note: "Includes a ₱175 service and delivery charge. Reconfirm at checkout.",
      },
      {
        label: "First-time jobseeker copy",
        amount: "₱0",
        tag: "Waived",
        note: "Once, with the barangay certification for first-time jobseekers.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱155 printed", time: "15 minutes" },
    sources: [
      { title: "Processing Requests for Copy Issuance of Civil Registry Documents", status: "verified", checked: "2026-12-05" },
      { title: "Public Advisory No. 86 — Viewable Online Service", status: "verified", checked: "2026-11-27" },
      { title: "PSA RSSO VI — Birth Certificate (appointments)", status: "verified", checked: "2026-12-07" },
      { title: "PSA Public Advisory No. 72", status: "verified", checked: "2026-12-07" },
    ],
    toVerify: [
      "Whether the 2023 office hours (Mon–Fri, 7:00 AM–5:00 PM) are still current.",
      "Press reports of PSA's advisory say viewable-online requests are paid at a PSA outlet. The walk-in or appointment rule at the Iloilo outlet is unconfirmed.",
    ],
    keywords: [
      "birth certificate", "birth cert", "psa birth", "psa", "nso", "live birth", "kapanganakan",
      "sertipiko ng kapanganakan", "pagkatawo", "sertipiko sang pagkatawo", "birthcert", "serbilis",
    ],
  },
  {
    id: "psa-cenomar",
    title: "PSA CENOMAR",
    shortTitle: "PSA CENOMAR",
    category: "civil",
    officeId: "psa-iloilo",
    officeLabel: "PSA Serbilis / Census Serbilis Center",
    link: "https://psa.gov.ph/cenomar",
    requirements: [
      { label: "Request details for the person named", level: "Mandatory" },
      { label: "Valid ID or authorization", level: "Mandatory" },
    ],
    steps: [
      "Choose online (psaserbilis.com.ph), an outlet or a PSA civil-registry office. Walk-ins at an outlet need an appointment from appointment.psa.gov.ph, except Viewable Online requests paid at the outlet.",
      "Give the personal and parental identifying information.",
      "Present ID or authorization if required.",
      "Pay the fee.",
      "Receive the viewable online copy, printed copy or delivery.",
    ],
    processing: {
      kind: "published",
      counter: "15 minutes at a Serbilis outlet after payment validation (PSA service standard)",
      note: "Other channels differ. Viewable online: within 1 working day.",
    },
    fees: [
      { label: "Printed copy at a PSA Serbilis outlet", amount: "₱210", tag: "Fixed", note: "₱180 processing fee + ₱30 documentary stamp tax." },
      { label: "Viewable online CENOMAR", amount: "₱185", tag: "Fixed" },
      {
        label: "Online request with door-to-door delivery",
        amount: "₱430",
        tag: "Unverified",
        note: "Not confirmed in PSA's charter. Reconfirm at checkout.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱210 printed", time: "15 minutes" },
    sources: [
      { title: "CENOMAR (PSA)", status: "verified", checked: "2026-12-07" },
      { title: "Processing Requests for Copy Issuance of Civil Registry Documents", status: "verified", checked: "2026-12-05" },
    ],
    toVerify: [
      "The Iloilo outlet's directory entry does not itemize its services, so CENOMAR there rests on PSA's nationwide statement.",
      "Whether the 2023 office hours are still current.",
    ],
    keywords: [
      "cenomar", "certificate of no marriage", "no marriage", "single", "walang asawa", "wala asawa",
      "kasal", "magpakasal", "pagpakasal", "kasalan", "wedding", "marriage", "marry", "getting married", "psa",
    ],
  },

  // ───────────────────────── Clearances ─────────────────────────
  {
    id: "nbi-clearance-regular",
    title: "Regular NBI Clearance",
    shortTitle: "NBI clearance",
    category: "nbi",
    officeId: "nbi-iloilo",
    officeLabel: "NBI Western Visayas Regional Office (WEVRO)",
    link: "https://clearance.nbi.gov.ph/",
    requirements: [
      {
        label: "Two valid, original government-issued IDs (such as a passport, driver's license, National ID, UMID, Postal ID or PSA birth certificate)",
        level: "Mandatory",
      },
      { label: "An online account at the NBI clearance portal", level: "Mandatory" },
      { label: "The payment reference number or QR code", level: "Mandatory" },
    ],
    steps: [
      "Register or log in at clearance.nbi.gov.ph and verify the account with the one-time code.",
      "Complete the Applicant Information Form. Names must match your IDs exactly.",
      "Click Apply for Clearance and select the ID you will bring.",
      "Choose the Iloilo branch and an available date and time.",
      "Pay and save the reference number.",
      "Go to the branch on your schedule with the reference number, proof of payment and two IDs.",
      "Complete biometrics: photo, fingerprints and electronic signature.",
      "If there is no hit, the clearance is printed and released. If there is a hit, follow the return instructions.",
      "Renewing? If your clearance was issued after 2014 and your details haven't changed, use NBI Clearance Online Renewal (Quick Renewal, which asks for your NBI ID Number) and receive it by courier.",
    ],
    processing: {
      kind: "published",
      counter: "No hit: printed and released within minutes after biometrics and data verification",
      release: "Hit: return on the date NBI gives you, usually 5 to 10 working days, with no extra fee",
      note: "A hit means a similar or identical name matches a record.",
    },
    fees: [
      {
        label: "Basic clearance fee",
        amount: "₱130",
        tag: "Fixed",
        note: "Per NBI's application guide. NBI's Citizen's Charter also lists ₱115, ₱165 and ₱415 without saying which applies.",
      },
      {
        label: "E-payment service charge",
        amount: "₱25–30",
        tag: "Estimate",
        note: "Depends on the channel: GCash, Maya, 7-Eleven, Bayad Center or online banking.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱130 + e-payment fee", time: "Same day (no hit)" },
    sources: [
      { title: "NBI — How to Apply for NBI Clearance", status: "verified", checked: "2026-12-07" },
      { title: "NBI Clearance Offices", status: "verified", checked: "2026-12-07" },
      { title: "NBI Regional & District Offices", status: "verified", checked: "2026-12-07" },
      { title: "NBI Clearance Online Renewal", status: "verified", checked: "2026-12-07" },
      { title: "NBI Citizen's Charter — NBI Clearance Application", status: "verified", checked: "2026-12-07" },
    ],
    toVerify: [
      "NBI's pages differ on hours: the national charter says 7:00 AM–5:00 PM, the Iloilo listing 8:00 AM–5:00 PM.",
      "The Fort San Pedro address is confirmed only through NBI regional-office construction news, not as the clearance center.",
    ],
    keywords: [
      "nbi", "nbi clearance", "clearance nbi", "regular nbi", "renew nbi", "quick renewal", "criminal record", "travel",
      "employment", "klirans sang nbi", "wala rekord kriminal",
    ],
  },
  {
    id: "nbi-clearance-first-time-jobseeker",
    title: "NBI Clearance for First-Time Jobseekers",
    shortTitle: "NBI (first-time jobseeker)",
    category: "nbi",
    officeId: "nbi-iloilo",
    officeLabel: "NBI Western Visayas Regional Office (WEVRO)",
    link: "https://firsttimejobseekers.nbi.gov.ph/",
    requirements: [
      {
        label: "Barangay Certification with the barangay's official letterhead, dry seal and the signature of the Punong Barangay or an authorized officer",
        level: "Mandatory",
        related: "iloilo-barangay-certification-first-time-jobseeker",
      },
      {
        label: "Any two valid government-issued IDs or acceptable certificates (such as a birth certificate or voter's registration certificate)",
        level: "Mandatory",
        related: "psa-birth-certificate",
      },
      { label: "Signed Oath of Undertaking", level: "Mandatory" },
    ],
    steps: [
      "Apply at firsttimejobseekers.nbi.gov.ph.",
      "Go to the First-Time Jobseeker Lane at the Biometric Section.",
      "Present the barangay certification and two IDs or certificates. Your photo, fingerprints and signature are captured.",
      "Wait for verification and processing.",
      "If there is no hit, collect the printed clearance at the Printing Section. If there is a hit, return on the scheduled release date; if marked For Quality Control, you also go through an interview and verification.",
      "No online application? Walk in to any NBI Online Registration Counter, register through the first-time-jobseeker facility for a free reference number, then follow the same steps from the First-Time Jobseeker Lane.",
    ],
    processing: {
      kind: "published",
      counter: "No hit: 2 minutes 15 seconds with online application, 3 minutes 15 seconds for walk-ins (service standards, not queue times)",
      release: "Hit: return on the scheduled release date. The charter gives no number of days.",
      note: "A quality-control interview takes at least 15 minutes.",
    },
    fees: [
      {
        label: "First-time jobseeker clearance",
        amount: "₱0",
        tag: "Waived",
        note: "The NBI Citizen's Charter lists no fee for any step. The regular ₱130 and e-payment charge do not apply.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "Free", time: "Same day (no hit)" },
    sources: [
      { title: "NBI Citizen's Charter — NBI Clearance for First Time Job Seekers", status: "verified", checked: "2026-12-07" },
      { title: "NBI first-time jobseeker portal", status: "verified", checked: "2026-12-07" },
      { title: "NBI Clearance Offices", status: "verified", checked: "2026-12-07" },
    ],
    toVerify: [
      "Whether a payment-channel charge still applies.",
      "NBI does not name an Iloilo office specifically for first-time jobseekers; WEVRO is its listed Iloilo City clearance office.",
    ],
    keywords: [
      "nbi", "nbi clearance", "first time jobseeker", "first-time jobseeker", "first time job seeker", "jobseeker",
      "job seeker", "fresh graduate", "fresh grad", "unang trabaho", "una nga obra", "first job", "ra 11261", "libre", "free",
    ],
  },
  {
    id: "iloilo-barangay-certification-first-time-jobseeker",
    title: "Barangay Certification for First-Time Jobseekers (RA 11261)",
    shortTitle: "First-time jobseeker cert.",
    category: "barangay",
    officeId: "barangay",
    officeLabel: "The barangay hall of the applicant's barangay",
    link: "https://lawphil.net/statutes/repacts/ra2019/ra_11261_2019.html",
    requirements: [
      { label: "Be a Filipino citizen actively looking for work for the first time", level: "Mandatory" },
      { label: "At least 6 months' residence in the barangay issuing the certification", level: "Mandatory" },
      { label: "Signed Oath of Undertaking (the barangay provides and administers it)", level: "Mandatory" },
    ],
    steps: [
      "Go to the barangay hall of your residence.",
      "Declare that you are a first-time jobseeker and sign the Oath of Undertaking before the Punong Barangay or an authorized officer.",
      "Receive the signed and sealed Barangay Certification (RA 11261 Form 1). The barangay keeps its own original copy.",
      "Present the original certification to each agency when you request a covered document.",
      "After you get a job, report back to the barangay in person or by text or another channel.",
    ],
    processing: {
      kind: "none",
      note: "No fixed time is set. The benefit is valid for 1 year from the date the certification is issued.",
    },
    fees: [
      {
        label: "Barangay certification",
        amount: "₱0",
        tag: "Waived",
        note: "Free for the original copy. The waiver is used once, for one copy of each document; extra copies may be charged. It does not cover an LTO driver's license, DFA passport authentication or Apostille, PRC licensure exams or Civil Service exams.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "Free", time: "No fixed time" },
    sources: [
      { title: "IRR of RA 11261, Joint Memorandum Circular No. 001, s. 2019", status: "verified", checked: "2026-12-07" },
      { title: "Republic Act No. 11261", status: "verified", checked: "2026-12-07" },
      { title: "NBI Citizen's Charter — NBI Clearance for First Time Job Seekers", status: "related", checked: "2026-12-07" },
    ],
    toVerify: [
      "The rules do not say which documents prove 6 months of residency, so each barangay decides.",
      "No Iloilo-specific template or processing time is published; the certification uses the national RA 11261 Form 1.",
    ],
    keywords: [
      "first time jobseeker", "first-time jobseeker", "jobseeker", "job seeker", "ra 11261", "barangay certification",
      "barangay certificate", "brgy certificate", "certification", "unang trabaho", "una nga obra", "fresh graduate",
      "fresh grad", "barangay", "brgy", "free", "libre", "oath of undertaking",
    ],
  },

  // ───────────────────────── IDs and benefits ─────────────────────────
  {
    id: "philsys-national-id-replacement-damaged",
    title: "Physical National ID Replacement (damaged card)",
    shortTitle: "National ID replacement",
    category: "civil",
    officeId: "psa-iloilo",
    officeLabel: "PhilSys Registration Center (PSA), J. Villanueva Building, Iznart St.",
    link: "https://philsys.gov.ph/faq-frequently-asked-questions/",
    requirements: [
      { label: "The National ID with the peeled-off photo, which you surrender", level: "Mandatory" },
      { label: "The replacement request form, filled in with National ID personnel at the office", level: "Mandatory" },
    ],
    steps: [
      "Bring the card to the nearest PSA regional or provincial office, such as the Iloilo PhilSys Registration Center (Mon–Fri, 8:00 AM–5:00 PM).",
      "Present it to National ID personnel and fill in the replacement request form.",
      "Surrender the card with the completed form.",
      "Wait for PSA to notify you that the replacement is ready for release. You can track a card in delivery at tracking.phlpost.gov.ph.",
    ],
    processing: {
      kind: "none",
      note: "PSA publishes no delivery period. It notifies you when the replacement is ready for release.",
    },
    fees: [
      {
        label: "Replacement of a card with a peeled-off photo",
        amount: "₱0",
        tag: "Waived",
        note: "Per the PhilSys FAQ and an official PhilSys announcement.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "Free", time: "PSA notifies you" },
    sources: [
      { title: "PhilSys FAQs", status: "verified", checked: "2026-12-07" },
      { title: "PhilSys Registration Center directory", status: "verified", checked: "2026-12-07" },
      { title: "PSA public advisory on tracking the National ID", status: "verified", checked: "2026-12-07" },
    ],
    toVerify: [
      "PSA's published process covers only a card with a peeled-off photo. For a lost or stolen card, PSA says to wait for an official announcement.",
      "The 1–3 month production and delivery time is not confirmed.",
    ],
    keywords: [
      "national id", "philid", "phil id", "philsys", "damaged", "damage", "peeled", "peeled-off", "replacement",
      "replace", "sira", "nasira", "guba", "naguba", "palitan", "ilisan", "card", "national id card",
      "guba nga id", "ilisan ang id", "nasunog", "nasunug", "napunit", "plantsa", "papalitan", "palit", "bagong card",
    ],
  },
  {
    id: "philsys-digital-national-id",
    title: "Digital National ID Access",
    shortTitle: "Digital National ID",
    category: "civil",
    officeId: "philsys-online",
    officeLabel: "Online: national-id.gov.ph or the eGovPH app",
    link: "https://national-id.gov.ph/",
    requirements: [
      { label: "Registered in the National ID system", level: "Mandatory" },
      { label: "A mobile device with the eGovPH app (Google Play Store or Apple App Store)", level: "Mandatory" },
      { label: "Your demographic information and a live selfie for facial verification", level: "Mandatory" },
    ],
    steps: [
      "Be registered in the National ID system.",
      "Go to national-id.gov.ph or download the eGovPH app.",
      "Create an account and follow the app prompts.",
      "Complete identity confirmation, including a live selfie.",
      "View the Digital National ID in the app, or generate it through the website. A receiving party verifies it by scanning its QR code at everify.gov.ph/check.",
      "Take a screenshot for a personal copy, if desired. PSA authorizes a screenshot as a personal copy.",
    ],
    processing: {
      kind: "none",
      note: "PSA publishes no time for accessing, generating or verifying the Digital National ID.",
    },
    fees: [{ label: "Digital National ID", amount: "₱0", tag: "Waived", note: "Free, per a PSA announcement." }],
    feesNeedConfirmation: false,
    headline: { fee: "Free", time: "Online, no visit" },
    sources: [
      { title: "PhilSys Public Advisory No. 19", status: "verified", checked: "2026-12-07" },
      { title: "PhilSys Public Advisory No. 30", status: "verified", checked: "2026-12-07" },
      { title: "PSA, DICT roll out Digital National ID and authentication services", status: "verified", checked: "2026-12-07" },
      { title: "Digital National ID is free of charge (PSA)", status: "verified", checked: "2026-12-07" },
    ],
    toVerify: [
      "No minimum Android or iOS version is published.",
      "The ePhilID (the printable version issued after registration) is a different channel from the Digital National ID.",
    ],
    keywords: [
      "digital id", "digital national id", "ephilid", "e-philid", "egov", "egovph", "online id", "download id",
      "national id online", "national id", "philsys", "app", "phone", "selfie", "pending card", "card not yet delivered",
    ],
  },
  {
    id: "sss-membership-registration",
    title: "SSS Membership Registration",
    shortTitle: "SSS registration",
    category: "social",
    officeId: "sss-iloilo",
    officeLabel: "SSS Iloilo-Molo Branch (Festive Walk Mall Annex) or online",
    link: "https://www.sss.gov.ph/become-an-sss-member/",
    requirements: [
      { label: "The registrant verification form, online or at an SSS branch E-Center", level: "Mandatory" },
      { label: "The supporting documents you choose to upload (SSS publishes no list per member type)", level: "Mandatory" },
      {
        label: "If making a Temporary SS number Permanent: a PSA birth certificate or one primary ID, or two IDs that both carry a signature and at least one a photo",
        level: "Conditional",
        related: "psa-birth-certificate",
      },
    ],
    steps: [
      "Go to sss.gov.ph/become-an-sss-member and complete the registrant verification form.",
      "Open the link SSS emails you within 5 calendar days.",
      "Activate your My.SSS account within 30 days.",
      "Receive the SS number. A Temporary number can be used for contributions only; benefits and loans need a Permanent number.",
      "To make it Permanent, submit a PSA birth certificate or the IDs listed under requirements.",
    ],
    processing: {
      kind: "none",
      note: "SSS publishes no time for issuing an SS number online or at a branch, and none for changing a Temporary number to Permanent.",
    },
    fees: [
      { label: "SS-number registration", amount: null, tag: "Unverified", note: "SSS states no fee amount on its current page." },
      {
        label: "Monthly contribution (regular SS)",
        amount: "15% of the monthly salary credit",
        tag: "Statutory limits",
        note: "Split 10% employer and 5% employee. The monthly salary credit runs from ₱5,000 to ₱20,000; amounts above that up to ₱35,000 go to the MySSS Pension Booster. 2025 schedule; SSS has published no 2026 table. Self-employed, voluntary, OFW and non-working-spouse members follow their own tables.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "No fee stated", time: "Not published" },
    sources: [
      { title: "SSS — Become an SSS Member", status: "verified", checked: "2026-12-07" },
      { title: "SSS — Pay Contributions", status: "verified", checked: "2026-12-07" },
      { title: "2025 SSS Contribution Table", status: "verified", checked: "2026-12-07" },
      { title: "SSS bidding and procurement documents (Iloilo-Molo branch)", status: "office-only", checked: "2026-12-07" },
    ],
    toVerify: [
      "The branch's open days are not stated in the documents read (hours 8:00 AM–5:00 PM).",
      "A voluntary member must already have at least one contribution as an employee, self-employed or OFW member; an employed person is reported by the employer.",
    ],
    keywords: [
      "sss", "social security", "ss number", "sss number", "register", "registration", "membership", "member",
      "miyembro", "magparehistro", "contribution", "hulog", "bulan-bulan nga hulog", "my.sss", "mysss",
    ],
  },

  // ───────────────────────── DFA passports ─────────────────────────
  {
    id: "dfa-passport-new",
    title: "New Passport",
    shortTitle: "New passport",
    category: "social",
    officeId: "dfa-iloilo",
    officeLabel: "DFA Consular Office Iloilo, Robinsons Place Iloilo",
    link: "https://passport.gov.ph",
    requirements: [
      { label: "Confirmed online appointment", level: "Mandatory" },
      { label: "Personal appearance", level: "Mandatory" },
      { label: "Accomplished application form", level: "Mandatory" },
      {
        label: "PSA birth certificate on security paper, original and photocopy (a Local Civil Registrar copy if the PSA copy is unclear)",
        level: "Mandatory",
        related: "psa-birth-certificate",
      },
      { label: "Any one acceptable valid ID, with one photocopy", level: "Mandatory" },
      {
        label: "If a married woman using her husband's surname: PSA marriage contract or Report of Marriage",
        level: "Conditional",
      },
      {
        label: "If a minor: a parent or authorized adult comes along, with the parent's passport or valid ID, a marriage certificate if only one parent comes, and a school ID if any",
        level: "Conditional",
      },
      {
        label: "If a dual citizen: PSA birth certificate or Report of Birth, Identification Certificate, foreign passport and government IDs",
        level: "Conditional",
      },
    ],
    steps: [
      "Book an appointment at passport.gov.ph. Children 7 and under, PWDs, seniors, pregnant women, solo parents and OFWs with proof are exempt from the appointment.",
      "Pay the processing fee and appear on the appointment date. No photo is needed; DFA captures the photo and biometrics.",
      "Submit documents, complete biometrics and keep the official receipt.",
      "Claim the passport with the receipt. If the receipt is lost, submit an Affidavit of Loss.",
    ],
    processing: {
      kind: "published",
      release: "About 10 to 20 working days, plus courier delivery time",
      note: "DFA states it two ways: 20 working days regular and 10 expedited outside Metro Manila, or 12 working days outside NCR and 10–15 working days in general.",
    },
    fees: [
      { label: "Regular processing", amount: "₱950", tag: "Fixed" },
      { label: "Expedited processing", amount: "₱1,200", tag: "Fixed" },
      {
        label: "Payment-center convenience fee",
        amount: "₱50",
        tag: "Fixed",
        note: "When paying at an authorized payment center: Bayad Center, EcPay, Pera Hub, Robinsons Business Center and Department Stores.",
      },
      { label: "Penalty for a lost or mutilated passport", amount: "₱350", tag: "Fixed" },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱950 regular", time: "10–20 working days" },
    sources: [
      { title: "DFA — Requirements for First-time Applicants", status: "verified", checked: "2026-12-10" },
      { title: "DFA Directory of Consular Offices", status: "verified", checked: "2026-12-10" },
      { title: "DFA — Basic Information on the DFA ePayment Portal", status: "verified", checked: "2026-12-10" },
      { title: "DFA Passport FAQs", status: "verified", checked: "2026-12-10" },
    ],
    toVerify: [
      "Office hours conflict between DFA pages: the current directory says Mon–Fri, 8:00 AM–5:00 PM; older pages give shorter hours.",
      "The ₱50 fee is stated for payment centers in general, not for CO Iloilo specifically.",
      "Extra documents apply for late-registered births, no birth record, a dissolved marriage, discrepant records and naturalized citizens (see the DFA requirements page).",
    ],
    keywords: [
      "passport", "pasaporte", "new passport", "first passport", "first time passport", "apply passport", "dfa",
      "consular", "epassport", "abroad", "travel abroad", "mag-abroad", "bagong pasaporte", "bag-o nga pasaporte",
      "passport appointment",
    ],
  },
  {
    id: "dfa-passport-renewal",
    title: "Passport Renewal",
    shortTitle: "Passport renewal",
    category: "social",
    officeId: "dfa-iloilo",
    officeLabel: "DFA Consular Office Iloilo, Robinsons Place Iloilo",
    link: "https://passport.gov.ph",
    requirements: [
      { label: "Confirmed online appointment", level: "Mandatory" },
      { label: "Accomplished application form", level: "Mandatory" },
      { label: "Personal appearance", level: "Mandatory" },
      { label: "Current passport, with a photocopy of the data page", level: "Mandatory" },
      {
        label: "If renewing an older passport (brown, green, machine-readable maroon or older): PSA birth certificate on security paper and one valid ID, each with a photocopy",
        level: "Conditional",
        related: "psa-birth-certificate",
      },
      {
        label: "If your name changed: the original PSA documents for it (the PSA marriage certificate for a married name)",
        level: "Conditional",
      },
    ],
    steps: [
      "Book an appointment at passport.gov.ph.",
      "Pay the processing fee. No photo is needed.",
      "Attend the appointment for documents and biometrics.",
      "Claim the renewed passport with the official receipt.",
      "Damaged or mutilated passport: it is treated as a new application. Bring a notarized Affidavit of Explanation, the damaged passport and a PSA birth certificate, and pay the ₱350 penalty.",
      "Lost valid passport: apply as new with a Police Report and Affidavit of Loss in English (original and photocopy) and the ₱350 penalty. Allow an extra 15 business days clearing period.",
      "Lost expired passport: apply as new with an Affidavit of Loss and Police Report in English and the ₱350 penalty. If you have no photocopy of the lost passport, also bring a PSA birth certificate.",
    ],
    processing: {
      kind: "published",
      release: "About 10 to 20 working days, plus courier delivery time",
      note: "Same DFA sources as the new passport. A lost valid passport adds a 15 business day clearing period.",
    },
    fees: [
      { label: "Regular processing", amount: "₱950", tag: "Fixed" },
      { label: "Expedited processing", amount: "₱1,200", tag: "Fixed" },
      {
        label: "Payment-center convenience fee",
        amount: "₱50",
        tag: "Fixed",
        note: "When paying at an authorized payment center.",
      },
      { label: "Penalty for a lost, damaged or mutilated passport", amount: "₱350", tag: "Fixed" },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱950 regular", time: "10–20 working days" },
    sources: [
      { title: "DFA — Requirements for Renewal of Passport", status: "verified", checked: "2026-12-10" },
      { title: "DFA-OCA — Core Requirements for Adult Renewal Applications", status: "verified", checked: "2026-12-10" },
      { title: "DFA Directory of Consular Offices", status: "verified", checked: "2026-12-10" },
      { title: "DFA Passport FAQs", status: "verified", checked: "2026-12-10" },
    ],
    toVerify: [
      "Where DFA's two pages differ, this uses the stricter list (Police Report for a lost expired passport; notarized affidavit and PSA birth certificate for a damaged one).",
      "Reverting to a maiden name (widowhood, annulment, divorce) has separate requirements on the DFA-OCA page.",
    ],
    // a generic passport question ("how do I apply for a passport") is about a first passport
    prior: 0.85,
    keywords: [
      "passport", "pasaporte", "renew passport", "passport renewal", "expired passport", "lost passport",
      "damaged passport", "mutilated passport", "renew", "dfa", "consular", "epassport", "nawala pasaporte",
      "nadula pasaporte", "expired", "paso na",
    ],
  },

  // ───────────────────────── LTO licenses and vehicle renewal ─────────────────────────
  {
    id: "lto-student-driver-permit",
    title: "Student-Driver's Permit (walk-in)",
    shortTitle: "Student driver's permit",
    category: "lto",
    officeId: "lto-iloilo",
    officeLabel: "LTO Region VI and Iloilo City District Office",
    link: "https://portal.lto.gov.ph",
    requirements: [
      { label: "APL form", level: "Mandatory" },
      { label: "Electronically transmitted medical certificate from an LTO-accredited clinic (original + 1 photocopy)", level: "Mandatory" },
      {
        label: "PSA/NSO birth certificate, PhilID, passport, local civil registry record or PSA marriage certificate (original + 1 photocopy)",
        level: "Mandatory",
        related: "psa-birth-certificate",
      },
      { label: "An ID with photo and signature (original + 1 photocopy)", level: "Mandatory" },
      {
        label: "Electronically transmitted certificate of the 15-hour Theoretical Driving Course from an LTO-accredited driving school, LTO Driver Education Center or TESDA center (original + 1 photocopy)",
        level: "Mandatory",
      },
      { label: "LTO Client ID from the LTO portal", level: "Mandatory" },
      { label: "If under 18: parent or guardian consent, with their ID", level: "Conditional" },
      { label: "If employed: TIN", level: "Conditional" },
      {
        label: "If a foreigner: passport and visa (entry at least 1 month, visa at least 6 months), and a PSA-authenticated birth certificate if born in the Philippines",
        level: "Conditional",
      },
    ],
    steps: [
      "Check that you qualify: a Filipino aged 16 or above (a foreigner 18 or above), physically and mentally fit, able to read and write Filipino or English, with no unsettled traffic violation and the Theoretical Driving Course completed.",
      "Get a queue number.",
      "Submit the APL form and requirements at the Client Service Officer window.",
      "Pay at the cashier.",
      "Biometrics: fingerprints, photo and signature.",
      "Claim the permit at the releasing window.",
    ],
    processing: {
      kind: "published",
      counter: "About 1 hour 53 minutes in total, including waiting, from submission of complete requirements",
      note: "Valid 1 year; renew on or before the expiry date. After 2 years a new permit is required.",
    },
    fees: [
      { label: "Permit fee", amount: "₱150", tag: "Fixed" },
      { label: "Application fee", amount: "₱100", tag: "Fixed", note: "Total at LTO: ₱250." },
      { label: "Renewal or replacement of a lost or damaged permit", amount: "₱150", tag: "Fixed" },
      { label: "Computer fee", amount: "₱67.63", tag: "Variable", note: "Only when applicable, per LTO." },
      {
        label: "Driving course and medical certificate",
        amount: null,
        tag: "Variable",
        note: "LTO sets no fixed price for the 15-hour course or the medical certificate; private schools and clinics set their own.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱250 + providers", time: "About 2 hours" },
    sources: [
      { title: "LTO Citizen's Charter — Driver's License Transactions (DL-CC-2025)", status: "verified", checked: "2026-12-10" },
      { title: "LTO Region VI directory", status: "verified", checked: "2026-12-10" },
    ],
    toVerify: ["Current accreditation lists of driving schools and clinics (the available lists date from Oct 2022 and Feb 2023)."],
    providers: true,
    keywords: [
      "student permit", "student driver", "student driver's permit", "student license", "learner", "learn to drive",
      "matuto magmaneho", "magmaneho", "tdc", "theoretical driving course", "lto", "permit", "driving",
    ],
  },
  {
    id: "lto-non-professional-driver-license",
    title: "Non-Professional Driver's License, new (walk-in)",
    shortTitle: "Non-pro driver's license",
    category: "lto",
    officeId: "lto-iloilo",
    officeLabel: "LTO Region VI and Iloilo City District Office",
    link: "https://portal.lto.gov.ph",
    requirements: [
      { label: "APL form", level: "Mandatory" },
      { label: "Electronically transmitted medical certificate (original + 1 photocopy)", level: "Mandatory" },
      { label: "Electronically transmitted Practical Driving Course certificate (original + 1 photocopy)", level: "Mandatory" },
      { label: "Valid Student-Driver's Permit, held at least 1 month", level: "Mandatory", related: "lto-student-driver-permit" },
      { label: "If 17: parent or guardian consent, with their ID", level: "Conditional" },
      { label: "If employed: TIN", level: "Conditional" },
    ],
    steps: [
      "Check that you qualify: at least 17 (18 for foreigners), able to read and write Filipino or English, physically and mentally fit, with no unsettled traffic violation, and the Practical Driving Course passed at an LTO Driver Education Center, accredited driving school or TESDA center. Covers DL codes A, A1, B, B1 and B2.",
      "Get a queue number.",
      "Submit documents to the Client Service Officer.",
      "Pay the ₱100 application fee.",
      "Biometrics.",
      "Theoretical exam (about 1 hour 40 minutes).",
      "Practical driving test (about 1 hour 20 minutes).",
      "Pay the ₱585 license fee.",
      "Claim the official receipt and card.",
      "If you fail: retake the theoretical exam the next working day or any day, as long as the permit has not passed 2 years; retake the practical test after 7 calendar days with a new ₱100 application fee.",
    ],
    processing: {
      kind: "published",
      counter: "About 5 hours 38 minutes in total, including waiting",
      note: "Valid 5 years from your birthdate; 10 years on renewal with no traffic violations in those 5 years (RA 10930).",
    },
    fees: [
      { label: "Application fee", amount: "₱100", tag: "Fixed" },
      { label: "License fee", amount: "₱585", tag: "Fixed", note: "Total at LTO: ₱685." },
      {
        label: "Additional fees, only if requested with the application",
        amount: null,
        tag: "Fixed",
        note: "Revision of records ₱100; additional DL code ₱100; change of classification ₱100; license certification ₱100; replacement card ₱225; computer fee ₱67.63 when applicable.",
      },
      {
        label: "Driving course and medical certificate",
        amount: null,
        tag: "Variable",
        note: "Paid to the driving school and the clinic.",
      },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱685 + providers", time: "About 5½ hours" },
    sources: [
      { title: "LTO Citizen's Charter — Driver's License Transactions (DL-CC-2025)", status: "verified", checked: "2026-12-10" },
      { title: "LTO Citizen's Charter 2026, 1st Edition", status: "verified", checked: "2026-12-10" },
      { title: "Republic Act No. 10930", status: "verified", checked: "2026-12-10" },
    ],
    toVerify: ["Current accreditation lists of driving schools and clinics."],
    providers: true,
    keywords: [
      "driver's license", "drivers license", "driver license", "license", "lisensya", "lisensiya", "non-pro",
      "new license", "first license", "get a license", "car license", "motorcycle license",
      "non pro", "nonpro", "non-professional", "non professional", "pdc", "practical driving course", "lto", "driving",
    ],
  },
  {
    id: "lto-professional-driver-license",
    title: "Professional Driver's License, change of classification from non-professional (walk-in)",
    shortTitle: "Professional driver's license",
    category: "lto",
    officeId: "lto-iloilo",
    officeLabel: "LTO Region VI and Iloilo City District Office",
    link: "https://portal.lto.gov.ph",
    requirements: [
      { label: "APL form", level: "Mandatory" },
      { label: "Electronically transmitted medical certificate (original + 1 photocopy)", level: "Mandatory" },
      {
        label: "Your original valid or expired non-professional license (original + photocopy)",
        level: "Mandatory",
        related: "lto-non-professional-driver-license",
      },
      { label: "TIN", level: "Mandatory" },
    ],
    steps: [
      "Check that you qualify: at least 18, able to read and write Filipino or English, physically and mentally fit, with no unsettled traffic violation. You must have held the non-pro license at least 6 months for DL codes A and A1, or at least 1 year for B, B1 and B2. Demerit points delay the upgrade after fines are settled: 1–2 points, 3 months; 3–4 points, 6 months; 5 or more, 1 year.",
      "Get a queue number.",
      "Submit documents to the Client Service Officer.",
      "Pay the ₱100 application fee.",
      "Biometrics.",
      "Theoretical exam (about 1 hour 40 minutes). An expired non-pro license holder also takes the practical driving test.",
      "A driving skills rater validates your existing DL codes.",
      "Pay the ₱585 license fee.",
      "Claim the official receipt and card. If you fail the theoretical exam, reapply the next working day or any day.",
    ],
    processing: {
      kind: "published",
      counter: "About 4 hours 39 minutes in total, including waiting",
      note: "Valid 5 years from your birthdate, or 10 years on renewal with no traffic violations in the previous 5 years (RA 10930).",
    },
    fees: [
      { label: "Application fee", amount: "₱100", tag: "Fixed" },
      { label: "License fee", amount: "₱585", tag: "Fixed", note: "Total at LTO: ₱685." },
      {
        label: "Additional fees, only if other changes are requested",
        amount: null,
        tag: "Fixed",
        note: "Such as a revision of records or an added DL code, ₱100 each.",
      },
      { label: "Medical certificate", amount: null, tag: "Variable", note: "Paid to the clinic." },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "₱685 + clinic", time: "About 4½ hours" },
    sources: [
      { title: "LTO Citizen's Charter — Driver's License Transactions (DL-CC-2025)", status: "verified", checked: "2026-12-10" },
      { title: "Republic Act No. 10930", status: "verified", checked: "2026-12-10" },
    ],
    toVerify: ["Current accreditation lists of clinics."],
    providers: true,
    prior: 0.8,
    keywords: [
      "professional license", "professional driver", "pro license", "professional driver's license", "propesyonal",
      "jeepney driver", "tricycle driver", "taxi driver", "for hire", "restriction code", "change classification",
      "upgrade license", "lto", "driving",
    ],
  },
  {
    id: "lto-vehicle-registration-renewal",
    title: "Motor Vehicle Registration Renewal (car and motorcycle)",
    shortTitle: "Vehicle registration renewal",
    category: "lto",
    officeId: "lto-iloilo",
    officeLabel: "LTO Region VI and Iloilo City District Office, or online through LTMS",
    link: "https://portal.lto.gov.ph",
    requirements: [
      {
        label: "Insurance: an electronically authenticated Certificate of Cover from an Insurance Commission-accredited insurer (a GSIS COC for government vehicles)",
        level: "Mandatory",
      },
      {
        label: "Inspection: an electronic MVIS report from a Private Motor Vehicle Inspection Center, or an LTO inspection report with a Certificate of Emission Compliance from a private emission testing center (not for online renewal)",
        level: "Mandatory",
      },
      { label: "If renewing online: a previous LTMS renewal transaction", level: "Conditional" },
      { label: "If it is the first renewal in the old system: a photocopy of the OR/CR (not needed online)", level: "Conditional" },
    ],
    steps: [
      "Check your schedule: the last digit of the plate sets the month (1 = January through 9 = September, 0 = October), and the middle digit sets the week (1–3 first week, 4–6 second, 7–8 third, 9 and 0 fourth).",
      "Online: log in to the LTMS public portal (portal.lto.gov.ph). The system checks your requirements.",
      "Click Proceed to Payment, choose a payment channel and save the application confirmation.",
      "Pay, then receive the official receipt by email.",
      "Walk-in instead: give your Client ID number. The evaluator validates it and prints the application confirmation, then you pay the fees at an authorized LTO district or extension office.",
    ],
    processing: {
      kind: "published",
      counter: "About 2 hours 6 minutes via LTMS, from the start of processing",
    },
    fees: [
      { label: "Legal Research Fund (portal standard fee)", amount: "₱10", tag: "Fixed" },
      {
        label: "Registration fee and Motor Vehicle User's Charge",
        amount: null,
        tag: "Variable",
        note: "Assessed per vehicle from its weight and year model. The charter's MVUC examples: motorcycle without sidecar ₱240, with sidecar ₱300; light car up to 1,600 kg, year model 2001 onwards, ₱1,600. Electric and hybrid vehicles get a 30% and 15% MVUC discount.",
      },
      { label: "Late (delinquent) registration penalty", amount: "50%", tag: "Fixed" },
      { label: "New plate, only if needed", amount: "₱450 car · ₱120 motorcycle", tag: "Fixed" },
      { label: "Convenience fee", amount: null, tag: "Variable", note: "Depends on the payment channel." },
    ],
    feesNeedConfirmation: false,
    headline: { fee: "Assessed per vehicle", time: "About 2 hours" },
    sources: [
      { title: "LTO Citizen's Charter — Motor Vehicle Transactions (MV-CC-2025), pp. 204–210", status: "verified", checked: "2026-12-10" },
    ],
    toVerify: ["LTO publishes no list of Iloilo inspection or emission centers and no fixed price for them."],
    keywords: [
      "vehicle registration", "renew registration", "registration renewal", "car registration", "motorcycle registration",
      "motor registration", "register car", "register motorcycle", "rehistro", "orcr", "or cr", "plate", "plaka",
      "mvuc", "ltms", "emission", "pmvic", "insurance", "sasakyan", "kotse", "motor", "motorcycle", "car", "vehicle",
      "tricycle", "renew",
    ],
  },
];

export const CATEGORY_LABELS: Record<string, string> = {
  business: "Business permits",
  civil: "National ID and civil registry",
  nbi: "NBI clearances",
  lto: "LTO licenses and vehicle renewal",
  social: "SSS and passports",
  barangay: "Barangay documents",
};
