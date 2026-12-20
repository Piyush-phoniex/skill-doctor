import { CertificateView, type CertificateEntryView } from "@/components/CertificateView";

const SAMPLE_ENTRIES: CertificateEntryView[] = [
  { skill: "python", level: 4, label: "Proficient", issuedAt: "2026-12-19T00:00:00.000Z" },
  { skill: "sql", level: 1, label: "Novice", issuedAt: "2026-12-19T00:00:00.000Z" },
];

/**
 * A sample of the certificate the tests produce. It uses the same certificate
 * design with sample data, marked as practice and unverified.
 */
export function CertificateCard() {
  return (
    <CertificateView
      name="Ananya Rao"
      entries={SAMPLE_ENTRIES}
      issuedOn="Dec 19, 2026"
      certificateId="SD-PY-20261219-4821"
    />
  );
}
