// The basketball, volleyball and futsal lines in the hero, overlapping as they
// do on a university gym floor. They are decoration only and hidden from screen
// readers. From tablets up they fill the right side of the hero, beside the
// text. On phones they are behind the text: dimmed, a quarter turn round so
// the hoop is at the bottom, and a little wider than the screen.
//
// Everything is in metres, all at one scale, so each number below is the one
// in the sport's rule book. Basketball: x is minus the distance from the end
// line, which is the right edge of the picture; y = 0 is the middle of the
// court. Only the lines are drawn thicker (17 cm, not 5), to be seen.
//
// All three courts have the same centre, as they do in a real gym: the net
// is over the middle of the basketball court. Only the half on this side is
// drawn, so the volleyball court ends inside the key.
const CENTRE = 28 / 2; // of a 28 m basketball court, from the end line

// Basketball (FIBA Official Basketball Rules 2026, article 2.5)
const BACKBOARD = 1.2; // from the end line
const HOOP = 1.575; // centre of the hoop, from the end line
const NO_CHARGE = 1.3; // radius of the no-charge semicircle
const FREE_THROW = 5.8; // free-throw line, from the end line
const KEY = 4.9 / 2; // half the width of the key
const FREE_THROW_CIRCLE = 1.8; // radius
const THREE = 6.75; // radius of the three-point arc, around the hoop
const CORNER = 15 / 2 - 0.9; // the straight parts, 0.9 m from the sidelines
// Where the arc is as wide as the straight parts, so they meet exactly.
const THREE_START = HOOP + Math.sqrt(THREE ** 2 - CORNER ** 2);

// Volleyball (FIVB Official Volleyball Rules, rule 1). The net is at CENTRE.
const VOLLEYBALL = 9; // half a court is 9 by 9 m
const ATTACK = 3; // attack line, from the net

// Futsal, or indoor soccer (FIFA Futsal Laws of the Game, law 1). The halfway
// line is at CENTRE too. The goals are outside the picture.
const CENTRE_CIRCLE = 3; // radius

type CourtLinesProps = {
  /** From tablets up, smaller lines for a shorter hero. They stay still. */
  short?: boolean;
};

export default function CourtLines({ short = false }: CourtLinesProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-17.2 -7.2 17.2 14.4"
      // Never cropped by its own box, and against the right edge (on phones,
      // after the quarter turn, the bottom edge).
      preserveAspectRatio="xMaxYMid meet"
      fill="none"
      strokeWidth="0.175"
      strokeLinecap="square"
      // On paper they are invisible. With print:hidden they would draw
      // themselves in again after the print window is closed.
      className={`absolute overflow-visible max-md:bottom-0 max-md:-left-[10%] max-md:aspect-square max-md:w-[120%] max-md:rotate-90 md:inset-y-0 md:right-0 md:h-full print:invisible ${short ? 'md:w-[min(40%,22rem)]' : 'draws-in md:w-[min(48%,46rem)]'}`}
    >
      {/* pathLength lets draw-line in globals.css draw every line in,
          whatever its length. The halfway line is longer than the hero is
          tall and is cut off at its edges. */}
      <g className="stroke-lilac max-md:stroke-lilac-dim">
        <path pathLength="1" d={`M${-CENTRE} -20V20`} />
        <circle pathLength="1" cx={-CENTRE} r={CENTRE_CIRCLE} />
      </g>
      {/* The line under the net comes first: it follows the lilac line down
          and covers it, and the rest of the court grows from there. */}
      <g className="stroke-gold max-md:stroke-gold-dim">
        <path
          pathLength="1"
          d={`M${-CENTRE} ${-VOLLEYBALL / 2}v${VOLLEYBALL}h${VOLLEYBALL}v${-VOLLEYBALL}z`}
        />
        <path
          pathLength="1"
          d={`M${-CENTRE + ATTACK} ${-VOLLEYBALL / 2}v${VOLLEYBALL}`}
        />
      </g>
      <g className="max-md:stroke-white-dim stroke-white">
        <path
          pathLength="1"
          d={`M0 ${-CORNER}H${-THREE_START}A${THREE} ${THREE} 0 0 0 ${-THREE_START} ${CORNER}H0`}
        />
        <path pathLength="1" d={`M0 ${-KEY}H${-FREE_THROW}V${KEY}H0`} />
        <path
          pathLength="1"
          d={`M${-FREE_THROW} ${-FREE_THROW_CIRCLE}a${FREE_THROW_CIRCLE} ${FREE_THROW_CIRCLE} 0 0 0 0 ${2 * FREE_THROW_CIRCLE}`}
        />
        <path
          pathLength="1"
          d={`M${-BACKBOARD} ${-NO_CHARGE}H${-HOOP}a${NO_CHARGE} ${NO_CHARGE} 0 0 0 0 ${2 * NO_CHARGE}H${-BACKBOARD}`}
        />
        {/* The backboard is 1.8 m wide and the hoop 0.45 m across. */}
        <path pathLength="1" d={`M${-BACKBOARD} -0.9V0.9`} />
        <circle pathLength="1" cx={-HOOP} r="0.225" />
      </g>
    </svg>
  );
}
