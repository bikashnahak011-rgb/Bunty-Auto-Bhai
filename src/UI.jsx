import React, { useEffect, useState } from "react";
import VoiceCaptions from "./voice/VoiceCaptions";
import VoiceSettings from "./voice/VoiceSettings";

import {
  g,
  BLOCK,
  missions,
  newGame,
  startMission,
  chooseRoute,
  upgrade,
  saveGame,
  distance,
  clamp
} from "./game";

function Button({ children, onClick, disabled, secondary = false }) {
  return (
    <button
      className={secondary ? "secondary" : ""}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function stars(n) {
  return "★".repeat(n) + "☆".repeat(3 - n);
}

function seconds(value) {
  const t = Math.max(0, Math.ceil(value));

  return (
    String(Math.floor(t / 60)).padStart(2, "0") +
    ":" +
    String(t % 60).padStart(2, "0")
  );
}

function Meter({ label, value, color }) {
  return (
    <div className="meter">
      <div className="meter-label">
        <span>{label}</span>
        <span>{Math.max(0, Math.round(value))}%</span>
      </div>

      <div className="track">
        <div
          className="fill"
          style={{
            width: `${clamp(value, 0, 100)}%`,
            background: value < 25 ? "#ff604e" : color
          }}
        />
      </div>
    </div>
  );
}

function MiniMap() {
  const scale = 0.65;
  const paths = [];

  const cx = Math.round(g.x / BLOCK);
  const cz = Math.round(g.z / BLOCK);

  for (let i = -3; i <= 3; i++) {
    const x = 90 + ((cx + i) * BLOCK - g.x) * scale;
    const z = 90 + ((cz + i) * BLOCK - g.z) * scale;

    paths.push(
      <path
        key={i}
        d={`M${x},0 V180 M0,${z} H180`}
        stroke="#657e77"
        strokeWidth="11"
      />
    );
  }

  const dx = (g.target.x - g.x) * scale;
  const dz = (g.target.z - g.z) * scale;

  const length = Math.hypot(dx, dz);
  const ratio = Math.min(1, 72 / Math.max(1, length));

  return (
    <svg viewBox="0 0 180 180" className="minimap">
      <rect width="180" height="180" fill="#1b4038" />

      {paths}

      <line
        x1="90"
        y1="90"
        x2={90 + dx}
        y2={90 + dz}
        stroke="#ffcb43"
        strokeWidth="2"
        strokeDasharray="5 4"
      />

      {g.traffic.map(t => (
        <circle
          key={t.id}
          cx={90 + (t.x - g.x) * scale}
          cy={90 + (t.z - g.z) * scale}
          r="2"
          fill="#efede1"
        />
      ))}

      <circle
        cx={90 + dx * ratio}
        cy={90 + dz * ratio}
        r="6"
        fill="#ffbe17"
        stroke="#fff6bc"
        strokeWidth="2"
      />

      <g transform={`translate(90,90) rotate(${g.a * 180 / Math.PI})`}>
        <path
          d="M0,-11 L8,8 L0,5 L-8,8 Z"
          fill="#77ffbb"
          stroke="#092c25"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}

function HUD() {
  const m = missions[g.mission];

  const d = g.target ? distance(g, g.target) : 0;

  const final = g.stage === "delivery" &&
    g.routeIndex === g.route.length - 1;

  const heading = Math.atan2(
    g.target.x - g.x,
    -(g.target.z - g.z)
  ) - g.a;

  const speed = Math.round(Math.abs(g.speed) * 3.6);

  const gear = g.speed < -0.4 ? "R"
    : speed < 2 ? "N"
    : speed < 20 ? "1"
    : speed < 40 ? "2"
    : speed < 60 ? "3" : "4";

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="glass objective">
          <small>0{g.mission + 1} / {m.district}</small>
          <h3>{m.title}</h3>

          <div>
            {g.stage === "pickup"
              ? "Pick up your passenger"
              : final
                ? "Deliver the package"
                : `Reach checkpoint ${g.routeIndex + 1}`}
          </div>

          {d < 9 && (final || g.stage === "pickup") && (
            <strong>SLOW DOWN TO STOP</strong>
          )}

          {g.routeLabel && <small>{g.routeLabel}</small>}
        </div>

        <div className="direction">
          <div
            className="arrow"
            style={{ transform: `rotate(${heading}rad)` }}
          >
            ↑
          </div>
          <b>{Math.round(d)} m</b>
        </div>

        <div className="glass timer">
          <small>TIME REMAINING</small>

          <div className={g.time < 15 ? "urgent" : ""}>
            {seconds(g.time)}
          </div>

          <b>₹{g.save.money.toLocaleString("en-IN")}</b>
        </div>
      </div>

      {g.messageTime > 0 && !g.comedyMessage && (
        <VoiceCaptions
          speaker={g.stage === "pickup" ? "BUNTY" : m.passenger}
          text={g.message}
          visible={g.save.voiceCaptions}
        />
      )}

{g.comedyMessage && (
  <div className="comedy-bubble">
    <div className="comedy-speaker">
      {g.comedyMessage.speaker}
    </div>

    <div className="comedy-text">
      {g.comedyMessage.text}
    </div>
  </div>
)}

      <div className="hud-bottom">
        <div className="map-frame">
          <MiniMap />
        </div>

        <div className="glass condition">
          <Meter label="AUTO" value={g.health} color="#7ce6a1" />
          <Meter label="CARGO" value={g.cargo} color="#ffcc4d" />
          <Meter label="MOOD" value={g.mood} color="#fa9773" />
          <Meter label="NITRO" value={g.nitro} color="#49d8fa" />
        </div>

        <div className="glass speed">
          <small>GEAR {gear}</small>
          <div>{String(speed).padStart(2, "0")}</div>
          <span>KM/H</span>
        </div>
      </div>

      <div className="help">
        WASD DRIVE · SPACE DRIFT · SHIFT NITRO · H HORN · R RESCUE · ESC PAUSE
      </div>

      {g.hit > 0 && (
        <div
          className="damage"
          style={{ opacity: g.hit * 1.45 }}
        />
      )}

      {g.boost && <div className="boost-effect" />}
    </div>
  );
}

function MainMenu() {
  return (
    <div className="menu-wrap">
      <div className="main-menu">
        <div className="eyebrow">★ A BUNTY ORIGINAL ★</div>

        <h1>
          AUTO
          <br />
          <span>BHAI</span>
        </h1>

        <div className="subtitle">ONE LAST DELIVERY</div>

        <p className="tagline">
          One auto. Five deliveries.
          <br />
          An entire city in your way.
        </p>

        <div className="button-list">
          <Button onClick={() => startMission(g.save.unlocked)}>
            {Object.keys(g.save.best).length
              ? "▶ CONTINUE"
              : "▶ START DRIVING"}
          </Button>

          <Button secondary onClick={() => { g.screen = "missions"; }}>
            MISSION SELECT
          </Button>

          <Button secondary onClick={() => { g.screen = "garage"; }}>
            GARAGE · ₹{g.save.money}
          </Button>

          <Button secondary onClick={() => { g.screen = "settings"; }}>
            SETTINGS
          </Button>

          <Button
            secondary
            onClick={() => {
              if (
                !Object.keys(g.save.best).length ||
                window.confirm("Reset your saved progress?")
              ) newGame();
            }}
          >
            NEW GAME
          </Button>
        </div>

        <div className="menu-footer">
          HORN OK PLEASE • EST. 2026
        </div>
      </div>
    </div>
  );
}

function Panel({ children, wide = false }) {
  return (
    <div className="overlay">
      <div className={`panel ${wide ? "wide" : ""}`}>
        {children}
      </div>
    </div>
  );
}

function MissionSelect() {
  return (
    <Panel wide>
      <small>BUNTY'S DELIVERY DIARY</small>
      <h2>Choose a mission</h2>

      {missions.map((m, i) => {
        const locked = i > g.save.unlocked;
        const record = g.save.best[i];

        return (
          <button
            className="mission-card"
            key={i}
            disabled={locked}
            onClick={() => startMission(i)}
          >
            <div className="number">0{i + 1}</div>

            <div className="mission-name">
              <b>{m.title}</b>
              <small>
                {locked ? "LOCKED" : `${m.district} · ₹${m.reward}`}
              </small>
            </div>

            <div className="record">
              {record ? stars(record.stars) : "☆☆☆"}
              {record && <small>{record.time.toFixed(1)}s</small>}
            </div>
          </button>
        );
      })}

      <Button secondary onClick={() => { g.screen = "menu"; }}>
        BACK
      </Button>
    </Panel>
  );
}

function Garage() {
  const upgrades = [
    ["engine", "Engine tuning", "More acceleration and higher top speed"],
    ["grip", "Monsoon tyres", "Better control on wet and loose surfaces"],
    ["armour", "Reinforced chassis", "Reduce collision damage"]
  ];

  return (
    <Panel wide>
      <small>RAJU AUTO WORKSHOP</small>
      <h2>Garage</h2>
      <h3 className="gold">Wallet: ₹{g.save.money}</h3>

      {upgrades.map(([key, name, description]) => {
        const level = g.save[key];
        const cost = (level + 1) * 300;

        return (
          <div key={key} className="upgrade">
            <div>
              <h3>{name}</h3>
              <p>{description}</p>
              <div className="gold">
                {"◆".repeat(level)}{"◇".repeat(3 - level)}
              </div>
            </div>

            <Button
              disabled={level >= 3 || g.save.money < cost}
              onClick={() => upgrade(key)}
            >
              {level >= 3 ? "MAX" : `₹${cost}`}
            </Button>
          </div>
        );
      })}

      <Button secondary onClick={() => { g.screen = "menu"; }}>
        BACK TO CITY
      </Button>
    </Panel>
  );
}

function Settings() {
  function set(key, value) {
    g.save[key] = value;
    saveGame();
  }

  return (
    <Panel>
      <small>MAKE IT YOUR RIDE</small>
      <h2>Settings</h2>

      <label>GRAPHICS QUALITY</label>

      <div className="row">
        {["low", "medium", "high"].map(q => (
          <Button
            key={q}
            secondary={g.save.quality !== q}
            onClick={() => set("quality", q)}
          >
            {q.toUpperCase()}
          </Button>
        ))}
      </div>

      <label>CAMERA DISTANCE · {g.save.camera} M</label>

      <input
        type="range"
        min="5"
        max="13"
        step="1"
        value={g.save.camera}
        onChange={e => set("camera", Number(e.target.value))}
      />

      <Button
        secondary
        onClick={() => set("sound", !g.save.sound)}
      >
        <label>
  CINEMATIC EFFECTS
</label>

<Button
  secondary
  disabled={g.save.quality === "low"}
  onClick={() =>
    set(
      "motionBlur",
      !g.save.motionBlur
    )
  }
>
  MOTION BLUR: {
    g.save.quality === "low"
      ? "DISABLED ON LOW"
      : g.save.motionBlur
        ? "ON"
        : "OFF"
  }
</Button>

{g.save.motionBlur &&
  g.save.quality !== "low" && (
    <>
      <label>
        MOTION BLUR STRENGTH · {
          Math.round(
            (g.save.blurStrength ?? 0.65) * 100
          )
        }%
      </label>

      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={g.save.blurStrength ?? 0.65}
        onChange={e =>
          set(
            "blurStrength",
            Number(e.target.value)
          )
        }
      />

      <p>
        Adds cinematic peripheral blur
        while driving at high speed.
      </p>
    </>
  )}

        SOUND: {g.save.sound ? "ON" : "OFF"}
      </Button>

      <VoiceSettings
        enabled={g.save.voiceEnabled}
        captions={g.save.voiceCaptions}
        volume={g.save.voiceVolume}
        onChange={set}
      />

      <Button onClick={() => { g.screen = "menu"; }}>
        DONE
      </Button>
    </Panel>
  );
}

function RouteChoice() {
  const m = missions[g.mission];

  return (
    <Panel>
      <small>PASSENGER ON BOARD</small>
      <h2>{m.passenger}</h2>

      <p className="quote">“{m.intro}”</p>

      <p>Delivery: {m.cargo}</p>

      <div className="route-options">
        <Button onClick={() => chooseRoute(false)}>
          SAFE ROUTE · ₹{m.reward}
        </Button>

        <p>Stay on paved streets and protect your cargo.</p>

        <Button secondary onClick={() => chooseRoute(true)}>
          RISKY SHORTCUT · +25%
        </Button>

        <p>Cut through dirt courtyards. Less grip, bigger reward.</p>
      </div>
    </Panel>
  );
}

function Pause() {
  return (
    <Panel>
      <small>CHAI BREAK</small>
      <h2>Paused</h2>

      <div className="controls">
        <span>W / ↑</span><span>Accelerate</span>
        <span>S / ↓</span><span>Brake / Reverse</span>
        <span>A D / ← →</span><span>Steer</span>
        <span>SPACE</span><span>Handbrake</span>
        <span>SHIFT</span><span>Nitro boost</span>
        <span>H</span><span>Honk</span>
        <span>R</span><span>Recover vehicle</span>
      </div>

      <Button onClick={() => { g.screen = "play"; }}>
        RESUME
      </Button>

      <Button secondary onClick={() => startMission(g.mission)}>
        RESTART MISSION
      </Button>

      <Button secondary onClick={() => { g.screen = "menu"; }}>
        MAIN MENU
      </Button>
    </Panel>
  );
}

function Results({ failed }) {
  const m = missions[g.mission];

  return (
    <Panel>
      <small>
        {failed
          ? "DELIVERY UNSUCCESSFUL"
          : g.mission === 4
            ? "THE CITY REMEMBERS"
            : "DELIVERY COMPLETE"}
      </small>

      <h2>{failed ? "Arre yaar!" : "Shabash, Bunty!"}</h2>

      {!failed && <div className="stars">{stars(g.stars)}</div>}

      <p className="quote">
        {failed ? g.failure : m.success}
      </p>

      <div className="stats">
        <div>Time <b>{g.elapsed.toFixed(1)}s</b></div>
        <div>Collisions <b>{g.crashes}</b></div>
        <div>Cargo <b>{Math.max(0, Math.round(g.cargo))}%</b></div>
        <div>Passenger mood <b>{Math.max(0, Math.round(g.mood))}%</b></div>

        {!failed && (
          <div className="gold">
            Payment <b>₹{g.earned}</b>
          </div>
        )}
      </div>

      {!failed && g.mission < 4 && (
        <Button onClick={() => startMission(g.mission + 1)}>
          NEXT DELIVERY →
        </Button>
      )}

      <Button
        secondary={!failed}
        onClick={() => startMission(g.mission)}
      >
        {failed ? "TRY AGAIN" : "REPLAY MISSION"}
      </Button>

      {!failed && (
        <Button secondary onClick={() => { g.screen = "garage"; }}>
          VISIT GARAGE
        </Button>
      )}

      <Button secondary onClick={() => { g.screen = "menu"; }}>
        MAIN MENU
      </Button>
    </Panel>
  );
}

export default function UI() {
  const [, redraw] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      redraw(v => v + 1);
    }, 50);

    return () => clearInterval(id);
  }, []);

  switch (g.screen) {
    case "menu": return <MainMenu />;
    case "missions": return <MissionSelect />;
    case "garage": return <Garage />;
    case "settings": return <Settings />;
    case "play": return <HUD />;
    case "route": return <RouteChoice />;
    case "pause": return <Pause />;
    case "failed": return <Results failed />;
    case "complete": return <Results failed={false} />;
    default: return null;
  }
}
