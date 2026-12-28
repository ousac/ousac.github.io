import TextPage from '@/components/TextPage';
import { settings } from '@/lib/content';
import { mailto } from '@/lib/mailto';
import { pageMetadata } from '@/lib/metadata';
import { routes } from '@/lib/routes';

export const metadata = pageMetadata({
  title: 'Code of conduct',
  description:
    'The standards of behaviour OUSAC expects at its conference and in its community, how they are enforced and how to report a concern.',
  path: routes.conduct,
});

// The wording of this policy is agreed text: change it only on purpose.
export default function CodeOfConduct() {
  return (
    <TextPage title="Code of conduct">
      <p className="text-lg">
        The Ontario Universities Sports Analytics Coalition (OUSAC) is dedicated
        to providing a harassment-free conference experience for everyone,
        regardless of gender, gender identity and expression, sexual
        orientation, disability, physical appearance, body size, race, age, or
        religion.
      </p>

      <h2>Our pledge</h2>
      <p>
        We pledge to make participation in our community a harassment-free
        experience for everyone, regardless of age, body size, visible or
        invisible disability, ethnicity, sex characteristics, gender identity
        and expression, level of experience, education, socio-economic status,
        nationality, personal appearance, race, religion, or sexual identity and
        orientation.
      </p>

      <h2>Our standards</h2>
      <p>
        <strong>Positive Environment.</strong> Examples of behavior that
        contributes to a positive environment for our community include:
        Demonstrating empathy and kindness toward other people; Being respectful
        of differing opinions, viewpoints, and experiences; Giving and
        gracefully accepting constructive feedback. If a participant engages in
        harassing behavior, the conference organizers may take any action they
        deem appropriate, including warning the offender or expulsion from the
        conference with no refund. If you&apos;re being harassed, notice that
        someone else is being harassed, or have any other concerns, please
        contact a member of conference staff immediately.
      </p>
      <p>
        <strong>Unacceptable Behavior.</strong> Examples of unacceptable
        behavior include: The use of sexualized language or imagery, and sexual
        attention or advances of any kind; Trolling, insulting or derogatory
        comments, and personal or political attacks; Public or private
        harassment; Publishing others&apos; private information, such as a
        physical or email address, without their explicit permission.
      </p>

      <h2>Enforcement responsibilities</h2>
      <p>
        Conference organizers are responsible for clarifying and enforcing our
        standards of acceptable behavior and will take appropriate and fair
        corrective action in response to any behavior that they deem
        inappropriate, threatening, offensive, or harmful.
      </p>
      <p>
        Community leaders have the right and responsibility to remove, edit, or
        reject comments, commits, code, wiki edits, issues, and other
        contributions that are not aligned to this Code of Conduct, and will
        communicate reasons for moderation decisions when appropriate.
      </p>

      <h2>Scope</h2>
      <p>
        This Code of Conduct applies within all community spaces, and also
        applies when an individual is officially representing the community in
        public spaces. Examples of representing our community include using an
        official e-mail address, posting via an official social media account,
        or acting as an appointed representative at an online or offline event.
      </p>

      <h2>Contact info</h2>
      <p>
        For specific questions or to report incidents, please contact the
        organizing committee at{' '}
        {/* No subject on purpose: someone may be reporting harm. */}
        <a href={mailto(settings.email)}>{settings.email}</a>.
      </p>
    </TextPage>
  );
}
