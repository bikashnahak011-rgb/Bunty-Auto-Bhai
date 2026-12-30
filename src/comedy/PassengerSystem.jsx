export const PASSENGERS = {
  talkative: {
    name: "Sharma Uncle",

    emoji: "🗣️",

    interval: [8, 14],

    moodMultiplier: 1,

    idle: [
      "Bhaiya, main bhi auto chalata tha.",
      "Mere bete ka startup hai.",
      "Aap galat gear mein chala rahe ho.",
      "1987 mein traffic bahut kam tha.",
      "Mujhe politics mein jaana chahiye tha."
    ],

    fast: [
      "Arre wah! Formula Auto!",
      "Mere zamaane mein bhi aise chalate the."
    ],

    crash: [
      "Maine bola tha brake lagao!",
      "Driving licence asli hai na?"
    ],

    horn: [
      "Horn achha hai. Kitne ka liya?"
    ]
  },

  angry: {
    name: "Complaint Aunty",

    emoji: "😡",

    interval: [9, 15],

    moodMultiplier: 1.35,

    idle: [
      "AC nahi hai kya?",
      "Itna vibration kyun hai?",
      "Seat comfortable nahi hai.",
      "Ye auto hai ya washing machine?"
    ],

    fast: [
      "Slow! Slow! SLOW!",
      "Mujhe abhi aur jeena hai!"
    ],

    crash: [
      "Main complaint karungi!",
      "Aapko driving kisne sikhayi?"
    ],

    horn: [
      "Mere kaan bhi hain!"
    ]
  },

  sleepy: {
    name: "Sleepy Babu",

    emoji: "😴",

    interval: [16, 23],

    moodMultiplier: 0.65,

    idle: [
      "Zzzzzzz...",
      "Bas paanch minute aur...",
      "Pahunch jaaye toh utha dena."
    ],

    fast: [
      "Sapne mein ud raha hoon kya?"
    ],

    crash: [
      "Pahunch gaye kya?",
      "Earthquake?!"
    ],

    horn: [
      "Kisne alarm lagaya?"
    ]
  },

  student: {
    name: "Late College Student",

    emoji: "⏰",

    interval: [7, 12],

    moodMultiplier: 1.1,

    idle: [
      "Bhaiya, aur kitna time lagega?",
      "Ab kitna time lagega?",
      "Attendance already 42 percent hai.",
      "Exam start ho gaya hoga!"
    ],

    fast: [
      "Yes bhaiya! Full speed!",
      "Aaj attendance bach jayegi!"
    ],

    crash: [
      "Aaj bhi absent!",
      "Mummy ko mat batana!"
    ],

    horn: [
      "Sabko side karo bhaiya!"
    ]
  },

  inspector: {
    name: "Inspector Desai",

    emoji: "👮",

    interval: [12, 18],

    moodMultiplier: 1.2,

    idle: [
      "Licence hai na?",
      "Traffic rules pata hain?",
      "Main technically off duty hoon."
    ],

    fast: [
      "Speed limit yaad hai?",
      "Notebook nikaalun?"
    ],

    crash: [
      "Naam aur registration number!",
      "Interesting driving technique."
    ],

    horn: [
      "Unnecessary honking!"
    ]
  }
};

const BUNTY_REPLIES = [
  "Bhai, meter chal raha hai.",
  "Aap tension mat lo.",
  "Aaj Bunty sambhal lega.",
  "Google Maps ko bhi doubt hai.",
  "Patience rakho, petrol mehenga hai.",
  "Auto hai, helicopter nahi!"
];

function pick(list) {
  return list[
    Math.floor(Math.random() * list.length)
  ];
}

function interval(personality) {
  const [min, max] = personality.interval;

  return min + Math.random() * (max - min);
}

export function startPassenger(g) {
  const missionTypes = [
    "student",
    "talkative",
    "inspector",
    "sleepy",
    "angry"
  ];

  const type = missionTypes[g.mission] ||
    pick(Object.keys(PASSENGERS));

  const personality = PASSENGERS[type];

  g.passengerComedy = {
    type,

    timer: interval(personality),

    reactionCooldown: 0,

    lastLine: "",

    pendingReply: "",

    replyTimer: 0,

    previousSpeed: 0,

    sleeping: type === "sleepy"
  };
}

export function passengerSpeak(
  g,
  speaker,
  text,
  duration = 3
) {
  g.comedyMessage = {
    speaker,
    text,
    remaining: duration
  };
}

export function passengerReaction(
  g,
  event
) {
  const state = g.passengerComedy;

  if (
    !state ||
    g.stage !== "delivery" ||
    state.reactionCooldown > 0
  ) {
    return;
  }

  const personality = PASSENGERS[state.type];

  const lines = personality[event];

  if (!lines?.length) return;

  passengerSpeak(
    g,
    `${personality.emoji} ${personality.name}`,
    pick(lines)
  );

  state.reactionCooldown = 4;

  if (event === "crash") {
    state.sleeping = false;
  }
}

export function updatePassenger(g, dt) {
  if (g.comedyMessage) {
    g.comedyMessage.remaining -= dt;

    if (g.comedyMessage.remaining <= 0) {
      g.comedyMessage = null;
    }
  }

  const state = g.passengerComedy;

  if (
    !state ||
    g.stage !== "delivery"
  ) {
    return;
  }

  const personality = PASSENGERS[state.type];

  state.timer -= dt;

  state.reactionCooldown = Math.max(
    0,
    state.reactionCooldown - dt
  );

  const speed = Math.abs(g.speed);

  if (
    state.sleeping &&
    state.previousSpeed - speed > 3
  ) {
    passengerReaction(g, "crash");
  }

  state.previousSpeed = speed;

  if (state.pendingReply) {
    state.replyTimer -= dt;

    if (
      state.replyTimer <= 0 &&
      !g.comedyMessage &&
      g.messageTime <= 0
    ) {
      passengerSpeak(
        g,
        "🛺 Bunty",
        state.pendingReply,
        2.8
      );

      state.pendingReply = "";

      return;
    }
  }

  if (
    state.timer > 0 ||
    g.comedyMessage ||
    g.messageTime > 0 ||
    g.time < 7
  ) {
    return;
  }

  const lines =
    speed > 18 && Math.random() < 0.6
      ? personality.fast
      : personality.idle;

  const available = lines.filter(
    line => line !== state.lastLine
  );

  const line = pick(
    available.length ? available : lines
  );

  state.lastLine = line;

  passengerSpeak(
    g,
    `${personality.emoji} ${personality.name}`,
    line,
    3.4
  );

  state.timer = interval(personality);

  if (Math.random() < 0.4) {
    state.pendingReply = pick(BUNTY_REPLIES);

    state.replyTimer = 4;
  }
}

export function passengerMoodMultiplier(g) {
  const state = g.passengerComedy;

  if (!state) return 1;

  return PASSENGERS[state.type]
    ?.moodMultiplier ?? 1;
}
