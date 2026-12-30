import React from "react";

export default function VoiceSettings({
  enabled,
  captions,
  volume,
  onChange
}) {
  return (
    <div className="voice-settings">
      <label>VOICE</label>
      <button
        type="button"
        onClick={() => onChange("voiceEnabled", !enabled)}
      >
        {enabled ? "ON" : "OFF"}
      </button>

      <label>CAPTIONS</label>
      <button
        type="button"
        onClick={() => onChange("voiceCaptions", !captions)}
      >
        {captions ? "ON" : "OFF"}
      </button>

      <label>VOICE VOLUME · {Math.round(volume * 100)}%</label>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={volume}
        onChange={event =>
          onChange("voiceVolume", Number(event.target.value))
        }
      />
    </div>
  );
}
