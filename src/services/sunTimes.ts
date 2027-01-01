/**
 * Prayer times from the position of the sun, with the low-precision formulas
 * of the US Naval Observatory (good to about a minute of arc until 2200).
 */
const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
const cos = (deg: number) => Math.cos((deg * Math.PI) / 180);
const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);
const degrees = (rad: number) => (rad * 180) / Math.PI;
const wrap = (n: number, size: number) => ((n % size) + size) % size;

const J2000 = Date.UTC(2000, 0, 1, 12);
const HOUR = 3600000;
/** Refraction and the radius of the disc: the upper limb touches the horizon. */
const HORIZON = 0.833;
/** Beyond it there are days without a sunrise or sunset; those of this latitude are used. */
const MAX_LATITUDE = 65;

/** Declination in degrees, and how far the sundial is ahead of the clock in hours. */
const sunAt = (ms: number) => {
  const days = (ms - J2000) / 86400000;
  const anomaly = 357.529 + 0.98560028 * days;
  const meanLongitude = 280.459 + 0.98564736 * days;
  const longitude = meanLongitude + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly);
  const tilt = 23.439 - 0.00000036 * days;
  const rightAscension = degrees(Math.atan2(cos(tilt) * sin(longitude), cos(longitude)));
  return {
    declination: degrees(Math.asin(sin(tilt) * sin(longitude))),
    equation: (wrap(meanLongitude - rightAscension + 180, 360) - 180) / 15,
  };
};

export interface TwilightRule {
  /** Degrees of the sun below the horizon at Fajr. */
  fajrAngle: number;
  /** Isha: degrees below the horizon, or minutes after Maghrib. */
  isha: { angle: number } | { minutes: number };
}

/**
 * The instants (epoch ms) of a calendar day at a place. `dayStart` is 00:00 UTC
 * of that date; near the date line the instants can fall on its neighbours.
 */
export const sunTimes = (dayStart: number, latitude: number, longitude: number, rule: TwilightRule) => {
  const lat = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, latitude));

  /** Follows the sun to the moment it describes: it moves while the day goes by. */
  const settle = (guessHour: number, next: (ms: number) => number): number => {
    let ms = dayStart + (guessHour - longitude / 15) * HOUR;
    for (let i = 0; i < 4; i++) ms = next(ms);
    return ms;
  };
  const noonOf = (ms: number) => dayStart + (12 - longitude / 15 - sunAt(ms).equation) * HOUR;
  /** When the sun stands `altitude` degrees high, before (-1) or after (1) noon. NaN if never. */
  const atAltitude = (altitude: number, side: -1 | 1, guessHour: number) =>
    settle(guessHour, (ms) => {
      const { declination } = sunAt(ms);
      const hourAngle = degrees(
        Math.acos((sin(altitude) - sin(declination) * sin(lat)) / (cos(declination) * cos(lat))),
      );
      return noonOf(ms) + (side * hourAngle * HOUR) / 15;
    });

  const dhuhr = settle(12, noonOf);
  const sunrise = atAltitude(-HORIZON, -1, 6);
  const maghrib = atAltitude(-HORIZON, 1, 18);
  // Asr: a shadow longer than at noon by the height of the object.
  const shadow = 1 + tan(Math.abs(lat - sunAt(dhuhr).declination));
  const asr = atAltitude(degrees(Math.atan(1 / shadow)), 1, 15);

  // Where the sun does not sink that deep, or only very late, the twilight is
  // given its share of the night: angle / 60.
  const night = 24 * HOUR - (maghrib - sunrise);
  const twilight = (angle: number, side: -1 | 1) => {
    const edge = side < 0 ? sunrise : maghrib;
    const longest = (night * angle) / 60;
    const ms = atAltitude(-angle, side, side < 0 ? 5 : 19);
    return Math.abs(ms - edge) <= longest ? ms : edge + side * longest;
  };

  return {
    fajr: twilight(rule.fajrAngle, -1),
    sunrise,
    dhuhr,
    asr,
    maghrib,
    isha: 'minutes' in rule.isha ? maghrib + rule.isha.minutes * 60000 : twilight(rule.isha.angle, 1),
  };
};
