import type { ScheduleItem, Speaker } from '@/lib/content/schema';
import { formatTime } from '@/lib/dates';

type ScheduleListProps = {
  items: ScheduleItem[];
  /** That year's speakers, used to turn `speakerIds` into names. */
  speakers: Speaker[];
  /** Only start times and titles, for a short overview. */
  compact?: boolean;
};

// The kind of session is written out, never shown by colour. Breaks, socials
// and remarks get no label: their titles already say what they are.
const typeLabels: Partial<Record<ScheduleItem['type'], string>> = {
  keynote: 'Keynote',
  panel: 'Panel',
  talk: 'Talk',
};

const rowClass = 'border-ink/25 border-b';

/** A day's schedule in Toronto time, all of it readable without clicking. */
export default function ScheduleList({
  items,
  speakers,
  compact = false,
}: ScheduleListProps) {
  if (compact) {
    return (
      <ol>
        {items.map((item) => (
          // The title sits beside the time while it has room for a long
          // word, and moves below it when it has not: on a small phone
          // with large text.
          <li
            key={item.id}
            className={`${rowClass} flex flex-wrap gap-x-6 py-3`}
          >
            <span className="flex-[0_0_5.25rem] font-bold">
              {formatTime(item.start)}
            </span>
            <span className="min-w-0 flex-[1_1_9rem] wrap-anywhere">
              {item.title}
            </span>
          </li>
        ))}
      </ol>
    );
  }

  const speakerNames = (ids: string[]) =>
    ids
      .map((id) => speakers.find((speaker) => speaker.id === id))
      .filter((speaker) => speaker !== undefined)
      .map(
        (speaker) =>
          `${speaker.firstName} ${speaker.lastName} (${speaker.organization})`
      )
      .join(', ');

  return (
    <ol>
      {items.map((item) => {
        // "Keynote: Ada Okafor (Toronto FC)", or whichever part exists.
        const who = [typeLabels[item.type], speakerNames(item.speakerIds)]
          .filter(Boolean)
          .join(': ');

        return (
          <li
            key={item.id}
            className={`${rowClass} gap-x-6 py-4.5 wrap-anywhere md:grid md:grid-cols-[12.5rem_minmax(0,1fr)] print:grid print:break-inside-avoid print:grid-cols-[11.5rem_minmax(0,1fr)] print:py-1.5`}
          >
            <p className="font-bold">
              {formatTime(item.start)}
              {item.end && ` to ${formatTime(item.end)}`}
            </p>
            <div className="mt-1 md:mt-0 print:mt-0">
              <p className="text-lg font-bold">{item.title}</p>
              {who && <p>{who}</p>}
              {item.description && (
                <p className="max-w-[40rem]">{item.description}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
