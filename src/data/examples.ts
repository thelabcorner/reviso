import type { DocumentExample, DocumentVersion } from "../lib/types";

const releaseVersions: DocumentVersion[] = [
  {
    id: "release-draft",
    version: "Draft",
    title: "Original draft",
    summary: "A first announcement with broad timing and unspecific performance language.",
    author: "Jordan Davis",
    initials: "JD",
    timestamp: "Mar 3 · 09:14",
    text: "We are releasing a new version of the reporting dashboard next week. It has some improvements to how data gets loaded, and the team thinks most customers will see it as faster. Admins can turn it on from settings whenever they want.",
  },
  {
    id: "release-r1",
    version: "Revision 1",
    title: "Tighten and add specifics",
    summary: "Sets a date, removes hedging, and clarifies the enablement path.",
    author: "Jordan Davis",
    initials: "JD",
    timestamp: "Mar 4 · 10:20",
    text: "We're releasing the redesigned reporting dashboard on Tuesday, March 11. It includes improvements to how data loads, and most customers will notice faster performance. Admins can enable it from Settings at any time.",
  },
  {
    id: "release-r2",
    version: "Revision 2",
    title: "Quantify the impact",
    summary: "Adds a measurable performance claim and migration detail.",
    author: "Priya Nair",
    initials: "PN",
    timestamp: "Mar 5 · 13:02",
    text: "We're releasing the redesigned reporting dashboard on Tuesday, March 11. It includes improvements to how data loads, and most customers will notice 40% faster performance. Admins can enable it from Settings at any time, with no downtime or migration required.",
  },
  {
    id: "release-r3",
    version: "Revision 3",
    title: "Refine the tone",
    summary: "Makes the announcement more direct and customer-facing.",
    author: "Jordan Davis",
    initials: "JD",
    timestamp: "Mar 6 · 08:46",
    text: "We're pleased to release the redesigned reporting dashboard on Tuesday, March 11. It streamlines how data loads, and most customers will notice 40% faster performance. Admins can enable it from Settings at any time, with no downtime or migration required.",
  },
];

const policyV09 = [
  "Acme Cloud processes customer data to provide, maintain, and improve the services described in each order form. Customer instructions must be documented, and Acme Cloud will not sell customer data or use it for advertising.",
  "Customer data is stored in Acme Cloud production environments and may be accessed by authorized personnel for support, security, and service operations. Access is logged and reviewed under our internal controls.",
  "Unless otherwise required by law, customer content is retained for the duration of the subscription. After termination, Acme Cloud will delete customer content within a reasonable period. Backup copies are removed during normal backup rotation.",
  "Acme Cloud uses technical and organizational safeguards designed to protect customer data. These safeguards include encryption, access controls, vulnerability management, and incident response procedures.",
  "Acme Cloud may engage third-party service providers to support delivery of the services. A list of providers is available on request, and customers may contact their account representative with questions.",
].join("\n\n");

const policyV10 = [
  "Acme Cloud processes customer data solely to provide, maintain, and secure the services described in each order form. Customer instructions must be documented, and Acme Cloud will not sell customer data or use it for advertising.",
  "Customer data is stored in Acme Cloud production environments and may be accessed by authorized personnel for support, security, and service operations. Access is logged and reviewed under our internal controls.",
  "Unless otherwise required by law, customer content is retained for the duration of the subscription. After termination, Acme Cloud will delete customer content within thirty (30) days. Backup copies are removed within ninety (90) days during normal backup rotation.",
  "Acme Cloud uses technical and organizational safeguards designed to protect customer data. These safeguards include encryption, access controls, vulnerability management, and incident response procedures.",
  "Acme Cloud may engage third-party service providers to support delivery of the services. A list of providers is available on request, and customers may contact their account representative with questions.",
].join("\n\n");

const policyV11 = [
  "Acme Cloud processes customer data solely to provide, maintain, and secure the services described in each order form. Customer instructions must be documented, and Acme Cloud will not sell customer data or use it for advertising.",
  "Customer data is stored in the region selected in the applicable order form and may be accessed by authorized personnel for support, security, and service operations. Access is logged and reviewed quarterly under our internal controls.",
  "Unless otherwise required by law, customer content is retained for the duration of the subscription. After termination, Acme Cloud will delete customer content within thirty (30) days. Backup copies are removed within ninety (90) days during normal backup rotation.",
  "Acme Cloud uses technical and organizational safeguards designed to protect customer data. These safeguards include encryption, access controls, vulnerability management, and incident response procedures.",
  "Acme Cloud may engage third-party service providers to support delivery of the services. A list of providers is available on request, and customers may contact their account representative with questions.",
].join("\n\n");

const policyV12 = [
  "Acme Cloud processes customer data solely to provide, maintain, and secure the services described in each order form. Documented customer instructions are reviewed before implementation, and Acme Cloud will not sell customer data or use it for advertising.",
  "Customer data is stored in the region selected in the applicable order form and may be accessed by authorized personnel for support, security, and service operations. Access is logged and reviewed quarterly under our internal controls.",
  "Unless otherwise required by law, customer content is retained for the duration of the subscription. After termination, Acme Cloud will delete customer content within thirty (30) days. Backup copies are removed within ninety (90) days during normal backup rotation.",
  "Acme Cloud uses technical and organizational safeguards designed to protect customer data. These safeguards include AES-256 encryption at rest, TLS 1.2 or higher in transit, least-privilege access controls, vulnerability management, and a tested incident response procedure.",
  "Acme Cloud may engage subprocessors to support delivery of the services. The current subprocessor list is available in the Trust Center, and customers may subscribe to receive notice before a new subprocessor is authorized.",
].join("\n\n");

const policyV20 = [
  "Acme Cloud processes customer data solely to provide, maintain, and secure the services described in each order form. Documented customer instructions are reviewed before implementation, and Acme Cloud will not sell customer data or use it for advertising.",
  "Customer data is stored in the region selected in the applicable order form and may be accessed by authorized personnel for support, security, and service operations. Access is logged and reviewed quarterly under our internal controls.",
  "Unless otherwise required by law, customer content is retained for the duration of the subscription. After termination, Acme Cloud will permanently delete customer content within thirty (30) days. Backup copies are removed within ninety (90) days during normal backup rotation. Customers may request an earlier deletion through the Trust Center.",
  "Acme Cloud uses risk-based technical and organizational safeguards designed to protect customer data. These safeguards include AES-256 encryption at rest, TLS 1.2 or higher in transit, least-privilege access controls, vulnerability management, and a tested incident response procedure.",
  "Acme Cloud may engage subprocessors to support delivery of the services. The current subprocessor list is available in the Trust Center, and customers may subscribe to receive thirty (30) days' notice before a new subprocessor is authorized.",
].join("\n\n");

const policyVersions: DocumentVersion[] = [
  {
    id: "policy-09",
    version: "v0.9",
    title: "Initial legal draft",
    summary: "Baseline processing, retention, security, and provider terms.",
    author: "Elena Rossi",
    initials: "ER",
    timestamp: "May 12 · 09:14",
    text: policyV09,
  },
  {
    id: "policy-10",
    version: "v1.0",
    title: "Retention windows defined",
    summary: "Replaces open-ended deletion language with measurable 30-day and 90-day commitments.",
    author: "Elena Rossi",
    initials: "ER",
    timestamp: "May 13 · 16:42",
    text: policyV10,
  },
  {
    id: "policy-11",
    version: "v1.1",
    title: "Regional processing clarified",
    summary: "Ties storage to the selected region and adds a quarterly access review.",
    author: "Priya Nair",
    initials: "PN",
    timestamp: "May 15 · 11:08",
    text: policyV11,
  },
  {
    id: "policy-12",
    version: "v1.2",
    title: "Security review incorporated",
    summary: "Adds encryption standards, least-privilege access, and subprocessor notices.",
    author: "Marcus Chen",
    initials: "MC",
    timestamp: "May 16 · 14:27",
    text: policyV12,
  },
  {
    id: "policy-20",
    version: "v2.0",
    title: "Final counsel approval",
    summary: "Adds early deletion requests, risk-based safeguards, and a notice period.",
    author: "Elena Rossi",
    initials: "ER",
    timestamp: "May 17 · 10:03",
    text: policyV20,
  },
];

export const DOCUMENTS: DocumentExample[] = [
  {
    id: "policy",
    title: "Data Processing & Retention Policy",
    category: "Governance / Customer data",
    initialVersionId: "policy-11",
    versions: policyVersions,
  },
  {
    id: "release",
    title: "Reporting dashboard release",
    category: "Product / Release notes",
    initialVersionId: "release-r2",
    versions: releaseVersions,
  },
];
