import type { BadgeDef } from '../types/badges';

// Height helpers: convert ft/in to inches. Default unrestricted range 5'9"–7'4".
const IN = { min: 69, max: 88 }; // 5'9" .. 7'4"

// 40 badges — thresholds are [Bronze, Silver, Gold, HallOfFame, Legend].
// gateLogic: 'single' (one gate), 'any' (OR across gates, best wins),
// 'all' (AND across gates, weakest wins).
export const BADGE_DEFS: BadgeDef[] = [
  // ---------------- Shooting (5) ----------------
  {
    id: 'deadeye', name: 'Deadeye', category: 'Shooting', gateLogic: 'any',
    description: "Reduces the effectiveness of a defender's contest on jump shots.",
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'midRange', thresholds: [73, 85, 92, 95, 99] },
      { attrId: 'threePoint', thresholds: [73, 85, 92, 95, 99] },
    ],
  },
  {
    id: 'limitlessRange', name: 'Limitless Range', category: 'Shooting', gateLogic: 'single',
    description: 'Extends effective 3-point shooting range well beyond the arc.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'threePoint', thresholds: [83, 89, 93, 96, 99] }],
  },
  {
    id: 'miniMarksman', name: 'Mini Marksman', category: 'Shooting', gateLogic: 'any',
    description: 'Boosts shooting ability for shorter players off the catch and off the dribble.',
    minHeightInches: 69, maxHeightInches: 75, // 5'9"–6'3"
    gates: [
      { attrId: 'midRange', thresholds: [71, 82, 94, 97, 99] },
      { attrId: 'threePoint', thresholds: [71, 82, 94, 97, 99] },
    ],
  },
  {
    id: 'setShotSpecialist', name: 'Set Shot Specialist', category: 'Shooting', gateLogic: 'any',
    description: 'Increases shot success on standstill catch-and-shoot jumpers.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'midRange', thresholds: [65, 78, 89, 93, 98] },
      { attrId: 'threePoint', thresholds: [65, 78, 89, 93, 98] },
    ],
  },
  {
    id: 'shiftyShooter', name: 'Shifty Shooter', category: 'Shooting', gateLogic: 'any',
    description: 'Improves shot quality immediately after a hesitation move or shot fake.',
    minHeightInches: 69, maxHeightInches: 83, // 5'9"–6'11"
    gates: [
      { attrId: 'midRange', thresholds: [76, 87, 91, 96, 99] },
      { attrId: 'threePoint', thresholds: [76, 87, 91, 96, 99] },
    ],
  },

  // ---------------- Playmaking (9) ----------------
  {
    id: 'ankleAssassin', name: 'Ankle Assassin', category: 'Playmaking', gateLogic: 'single',
    description: "Increases the chance of breaking a defender's ankles with a signature dribble move.",
    minHeightInches: 69, maxHeightInches: 82, // 5'9"–6'10"
    gates: [{ attrId: 'ballHandle', thresholds: [75, 86, 93, 95, 98] }],
  },
  {
    id: 'bailOut', name: 'Bail Out', category: 'Playmaking', gateLogic: 'single',
    description: 'Lets a jump-pass save an offensive player from a difficult driving situation.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'passAccuracy', thresholds: [85, 91, 94, 96, 99] }],
  },
  {
    id: 'breakStarter', name: 'Break Starter', category: 'Playmaking', gateLogic: 'single',
    description: 'Improves the accuracy of full-court outlet passes to start a fast break.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'passAccuracy', thresholds: [65, 75, 87, 93, 98] }],
  },
  {
    id: 'dimer', name: 'Dimer', category: 'Playmaking', gateLogic: 'single',
    description: "Boosts a teammate's shooting percentage immediately after receiving a pass.",
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'passAccuracy', thresholds: [55, 71, 82, 92, 98] }],
  },
  {
    id: 'handlesForDays', name: 'Handles for Days', category: 'Playmaking', gateLogic: 'single',
    description: 'Reduces stamina drain from ball-handling moves.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'ballHandle', thresholds: [71, 81, 90, 94, 97] }],
  },
  {
    id: 'lightningLaunch', name: 'Lightning Launch', category: 'Playmaking', gateLogic: 'single',
    description: 'Increases first-step speed when bringing the ball up the court.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'speedWithBall', thresholds: [68, 75, 86, 91, 94] }],
  },
  {
    id: 'strongHandle', name: 'Strong Handle', category: 'Playmaking', gateLogic: 'any',
    description: 'Reduces the chance of getting stripped while dribbling in traffic.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'ballHandle', thresholds: [60, 67, 73, 77, 80] },
      { attrId: 'strength', thresholds: [60, 65, 73, 84, 93] },
    ],
  },
  {
    id: 'unpluckable', name: 'Unpluckable', category: 'Playmaking', gateLogic: 'any',
    description: 'Further reduces steal attempts against strong ball-handlers and post players.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'ballHandle', thresholds: [70, 80, 92, 96, 99] },
      { attrId: 'postControl', thresholds: [75, 86, 96, 96, 99] },
    ],
  },
  {
    id: 'versatileVisionary', name: 'Versatile Visionary', category: 'Playmaking', gateLogic: 'single',
    description: 'Improves the success rate of difficult, non-standard passes.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'passAccuracy', thresholds: [70, 76, 84, 95, 99] }],
  },

  // ---------------- Finishing (11) ----------------
  {
    id: 'aerialWizard', name: 'Aerial Wizard', category: 'Finishing', gateLogic: 'any',
    description: 'Boosts finishing on alley-oops and lob dunks.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'drivingDunk', thresholds: [60, 70, 80, 89, 97] },
      { attrId: 'standingDunk', thresholds: [64, 75, 84, 92, 98] },
    ],
  },
  {
    id: 'floatGame', name: 'Float Game', category: 'Finishing', gateLogic: 'any',
    description: 'Increases success on floaters and runners in the lane.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'closeShot', thresholds: [65, 78, 86, 92, 98] },
      { attrId: 'drivingLayup', thresholds: [68, 78, 88, 95, 98] },
    ],
  },
  {
    id: 'hookSpecialist', name: 'Hook Specialist', category: 'Finishing', gateLogic: 'any',
    description: 'Improves accuracy on hook shots and short post moves.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'closeShot', thresholds: [60, 75, 87, 94, 99] },
      { attrId: 'postControl', thresholds: [61, 65, 80, 90, 97] },
    ],
  },
  {
    id: 'layupMixmaster', name: 'Layup Mixmaster', category: 'Finishing', gateLogic: 'single',
    description: 'Boosts variety and success of contested layup attempts.',
    minHeightInches: 69, maxHeightInches: 83, // 5'9"–6'11"
    gates: [{ attrId: 'drivingLayup', thresholds: [75, 85, 93, 97, 99] }],
  },
  {
    id: 'paintProdigy', name: 'Paint Prodigy', category: 'Finishing', gateLogic: 'single',
    description: 'Increases close-range finishing efficiency around the rim.',
    minHeightInches: 75, maxHeightInches: 88, // 6'3"–7'4"
    gates: [{ attrId: 'closeShot', thresholds: [73, 84, 92, 96, 99] }],
  },
  {
    id: 'physicalFinisher', name: 'Physical Finisher', category: 'Finishing', gateLogic: 'any',
    description: 'Improves the ability to finish through contact at the rim.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'strength', thresholds: [60, 67, 75, 83, 97] },
      { attrId: 'drivingLayup', thresholds: [70, 80, 90, 96, 97] },
    ],
  },
  {
    id: 'postFadePhenom', name: 'Post Fade Phenom', category: 'Finishing', gateLogic: 'any',
    description: 'Boosts accuracy of fadeaway shots from the post.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'postControl', thresholds: [60, 70, 79, 84, 90] },
      { attrId: 'midRange', thresholds: [61, 71, 80, 90, 94] },
    ],
  },
  {
    id: 'postPowerhouse', name: 'Post Powerhouse', category: 'Finishing', gateLogic: 'any',
    description: 'Increases finishing strength on post-up drop-step and power moves.',
    minHeightInches: 76, maxHeightInches: 88, // 6'4"–7'4"
    gates: [
      { attrId: 'postControl', thresholds: [64, 75, 85, 93, 98] },
      { attrId: 'strength', thresholds: [70, 79, 86, 95, 96] },
    ],
  },
  {
    id: 'postUpPoet', name: 'Post-Up Poet', category: 'Finishing', gateLogic: 'single',
    description: 'Improves footwork and finishing on standard post moves.',
    minHeightInches: 72, maxHeightInches: 88, // 6'0"–7'4"
    gates: [{ attrId: 'postControl', thresholds: [67, 77, 87, 95, 99] }],
  },
  {
    id: 'posterizer', name: 'Posterizer', category: 'Finishing', gateLogic: 'any',
    description: 'Increases the chance of throwing down a highlight-reel poster dunk.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'drivingDunk', thresholds: [73, 87, 93, 96, 99] },
      { attrId: 'vertical', thresholds: [65, 75, 80, 85, 90] },
    ],
  },
  {
    id: 'riseUp', name: 'Rise Up', category: 'Finishing', gateLogic: 'any',
    description: 'Boosts standing dunk success against a contest at the rim.',
    minHeightInches: 78, maxHeightInches: 88, // 6'6"–7'4"
    gates: [
      { attrId: 'standingDunk', thresholds: [72, 81, 90, 95, 99] },
      { attrId: 'vertical', thresholds: [60, 62, 66, 69, 71] },
    ],
  },

  // ---------------- Defense (10) ----------------
  {
    id: 'challenger', name: 'Challenger', category: 'Defense', gateLogic: 'single',
    description: 'Improves closeouts and contests on perimeter jump shots.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'perimeterDefense', thresholds: [71, 82, 92, 95, 99] }],
  },
  {
    id: 'glove', name: 'Glove', category: 'Defense', gateLogic: 'single',
    description: 'Increases on-ball steal success without fouling.',
    minHeightInches: 69, maxHeightInches: 84, // 5'9"–7'0"
    gates: [{ attrId: 'steal', thresholds: [67, 79, 91, 96, 99] }],
  },
  {
    id: 'highFlyingDenier', name: 'High-Flying Denier', category: 'Defense', gateLogic: 'any',
    description: 'Boosts the ability to block shots above the rim.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'block', thresholds: [68, 78, 88, 92, 99] },
      { attrId: 'vertical', thresholds: [60, 74, 80, 83, 85] },
    ],
  },
  {
    id: 'immovableEnforcer', name: 'Immovable Enforcer', category: 'Defense', gateLogic: 'any',
    description: 'Reduces the effect of being posted up or backed down.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'perimeterDefense', thresholds: [62, 72, 84, 89, 94] },
      { attrId: 'strength', thresholds: [71, 82, 85, 91, 92] },
    ],
  },
  {
    id: 'interceptor', name: 'Interceptor', category: 'Defense', gateLogic: 'single',
    description: 'Increases the chance of jumping passing lanes for a steal.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [{ attrId: 'steal', thresholds: [60, 73, 85, 94, 98] }],
  },
  {
    id: 'offBallPest', name: 'Off-Ball Pest', category: 'Defense', gateLogic: 'any',
    description: 'Improves ability to disrupt shots and passes while off the ball.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'interiorDefense', thresholds: [69, 76, 85, 94, 97] },
      { attrId: 'perimeterDefense', thresholds: [58, 68, 80, 87, 98] },
    ],
  },
  {
    id: 'onBallMenace', name: 'On-Ball Menace', category: 'Defense', gateLogic: 'any',
    description: 'Increases lateral quickness while guarding the ball on the perimeter.',
    minHeightInches: 69, maxHeightInches: 81, // 5'9"–6'9"
    gates: [
      { attrId: 'perimeterDefense', thresholds: [74, 85, 91, 96, 99] },
      { attrId: 'agility', thresholds: [70, 76, 80, 84, 86] },
    ],
  },
  {
    id: 'paintPatroller', name: 'Paint Patroller', category: 'Defense', gateLogic: 'any',
    description: 'Boosts interior shot contests and rim protection.',
    minHeightInches: IN.min, maxHeightInches: IN.max,
    gates: [
      { attrId: 'interiorDefense', thresholds: [60, 70, 77, 84, 89] },
      { attrId: 'block', thresholds: [74, 84, 93, 97, 99] },
    ],
  },
  {
    id: 'pickDodger', name: 'Pick Dodger', category: 'Defense', gateLogic: 'any',
    description: 'Improves ability to navigate around screens on defense.',
    minHeightInches: 69, maxHeightInches: 82, // 5'9"–6'10"
    gates: [
      { attrId: 'perimeterDefense', thresholds: [73, 83, 90, 97, 99] },
      { attrId: 'agility', thresholds: [71, 75, 79, 85, 92] },
    ],
  },
  {
    id: 'postLockdown', name: 'Post Lockdown', category: 'Defense', gateLogic: 'any',
    description: 'Increases resistance to post moves from bigger scorers.',
    minHeightInches: 77, maxHeightInches: 88, // 6'5"–7'4"
    gates: [
      { attrId: 'interiorDefense', thresholds: [74, 82, 88, 93, 99] },
      { attrId: 'strength', thresholds: [70, 78, 84, 92, 97] },
    ],
  },

  // ---------------- Rebounding (2) — AND across gates ----------------
  {
    id: 'boxoutBeast', name: 'Boxout Beast', category: 'Rebounding', gateLogic: 'all',
    description: 'Improves box-out positioning to secure rebounds.',
    minHeightInches: 75, maxHeightInches: 88, // 6'3"–7'4"
    gates: [
      { attrId: 'offensiveRebound', thresholds: [55, 70, 85, 94, 98] },
      { attrId: 'defensiveRebound', thresholds: [55, 70, 85, 94, 98] },
    ],
  },
  {
    id: 'reboundChaser', name: 'Rebound Chaser', category: 'Rebounding', gateLogic: 'all',
    description: 'Increases the chance of tracking down long or contested rebounds.',
    minHeightInches: 75, maxHeightInches: 88, // 6'3"–7'4"
    gates: [
      { attrId: 'offensiveRebound', thresholds: [60, 80, 92, 96, 99] },
      { attrId: 'defensiveRebound', thresholds: [60, 80, 92, 96, 99] },
    ],
  },

  // ---------------- General (3) ----------------
  {
    id: 'brickWall', name: 'Brick Wall', category: 'General', gateLogic: 'single',
    description: 'Improves screen-setting effectiveness on and off the ball.',
    minHeightInches: 77, maxHeightInches: 88, // 6'5"–7'4"
    gates: [{ attrId: 'strength', thresholds: [72, 83, 91, 95, 99] }],
  },
  {
    id: 'pogoStick', name: 'Pogo Stick', category: 'General', gateLogic: 'single',
    description: 'Increases second-jump quickness for put-back attempts.',
    minHeightInches: 76, maxHeightInches: 88, // 6'4"–7'4"
    gates: [{ attrId: 'vertical', thresholds: [63, 70, 77, 83, 88] }],
  },
  {
    id: 'slipperyOffBall', name: 'Slippery Off-Ball', category: 'General', gateLogic: 'any',
    description: 'Boosts speed and quickness while moving without the ball.',
    minHeightInches: 69, maxHeightInches: 81, // 5'9"–6'9"
    gates: [
      { attrId: 'speed', thresholds: [57, 73, 85, 92, 99] },
      { attrId: 'agility', thresholds: [57, 65, 77, 88, 96] },
    ],
  },
];

export const BADGE_CATEGORIES = [
  'Shooting',
  'Playmaking',
  'Finishing',
  'Defense',
  'Rebounding',
  'General',
] as const;

export const BADGE_DEFS_BY_CATEGORY = BADGE_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat] = BADGE_DEFS.filter((b) => b.category === cat);
    return acc;
  },
  {} as Record<(typeof BADGE_CATEGORIES)[number], BadgeDef[]>
);

export function getBadgeById(id: string): BadgeDef | undefined {
  return BADGE_DEFS.find((b) => b.id === id);
}
