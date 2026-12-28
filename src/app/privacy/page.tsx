import TextPage from '@/components/TextPage';
import { settings } from '@/lib/content';
import { mailto } from '@/lib/mailto';
import { pageMetadata } from '@/lib/metadata';
import { routes } from '@/lib/routes';

export const metadata = pageMetadata({
  title: 'Privacy policy',
  description:
    'What personal information OUSAC collects when you visit this website or take part in the conference, how it is used and who it is shared with.',
  path: routes.privacy,
});

// The wording of this policy is agreed text: change it only on purpose.
export default function PrivacyPolicy() {
  return (
    <TextPage title="Privacy policy">
      <p className="text-lg">
        This Privacy Policy describes how OUSAC (&quot;we&quot;, &quot;us&quot;,
        or &quot;our&quot;) collects, uses, and discloses your personal
        information when you visit our website or participate in our conference.
      </p>

      <h2>Information we collect</h2>
      <p>
        We collect information that you voluntarily provide to us when you
        register for the conference, submit an abstract, or contact us. This may
        include:
      </p>
      <ul>
        <li>Name and contact information (email address)</li>
        <li>University affiliation and role</li>
        <li>Dietary restrictions (for event catering)</li>
      </ul>

      <h2>How we use your information</h2>
      <p>We use the information we collect to:</p>
      <ul>
        <li>Facilitate your participation in OUSAC</li>
        <li>
          Communicate with you about event updates, schedules, and changes
        </li>
        <li>Process conference registrations</li>
        <li>Maintain the safety and security of our event</li>
      </ul>

      <h2>Information sharing</h2>
      <p>
        We do not sell your personal information. We may share your information
        with:
      </p>
      <ul>
        <li>
          Service providers who assist with event logistics (e.g., catering,
          venue security)
        </li>
        <li>
          Sponsors (only if you explicitly opt-in to share your resume or
          profile)
        </li>
        <li>Legal authorities, if required by law</li>
      </ul>

      <h2>Data security</h2>
      <p>
        We implement appropriate technical and organizational measures to
        protect the security of your personal information. However, please be
        aware that no method of transmission over the Internet is 100% secure.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this Privacy Policy from time to time. We will notify you
        of any changes by posting the new Privacy Policy on this page.
      </p>

      <h2>Contact us</h2>
      <p>
        If you have any questions about this Privacy Policy, please contact us
        at{' '}
        <a href={mailto(settings.email, settings.emailSubjects.privacy)}>
          {settings.email}
        </a>
        .
      </p>
    </TextPage>
  );
}
