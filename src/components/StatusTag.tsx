import { verificationLabel, type VerificationStatus } from '@/lib/archive/format';

export function StatusTag({
  status,
}: {
  status: VerificationStatus | 'recollection';
}) {
  return (
    <span className="status" data-status={status}>
      {verificationLabel(status)}
    </span>
  );
}
