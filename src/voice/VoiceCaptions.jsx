import React from "react";

export default function VoiceCaptions({
  speaker,
  text,
  visible = true
}) {
  if (!visible || !text) return null;

  return (
    <div className="dialogue voice-captions" role="status" aria-live="polite">
      {speaker && <small>{speaker}</small>}
      <div>{text}</div>
    </div>
  );
}
