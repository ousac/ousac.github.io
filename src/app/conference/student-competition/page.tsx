import ForwardPage, { forwardMetadata } from '@/components/ForwardPage';

// An address from the old site. Where it goes is in src/lib/old-links.ts.
const from = '/conference/student-competition/';

export const metadata = forwardMetadata(from);

export default function Page() {
  return <ForwardPage from={from} />;
}
