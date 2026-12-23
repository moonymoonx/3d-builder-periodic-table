import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, SERIF, VERDIGRIS } from "./theme";

export const Caption: React.FC<{
  readonly label: string;
  readonly dark?: boolean;
  readonly bottom?: number;
  readonly top?: number;
}> = ({ label, dark = false, bottom = 42, top }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fadeIn = interpolate(frame, [0.18 * fps, 0.48 * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - 0.38 * fps, durationInFrames - 0.08 * fps],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <div
      style={{
        position: "absolute",
        left: 48,
        ...(top === undefined ? { bottom } : { top }),
        maxWidth: 1280,
        padding: "14px 22px",
        borderRadius: 22,
        backgroundColor: dark ? "rgba(21,16,12,0.78)" : "rgba(251,248,242,0.92)",
        color: dark ? "#F2E8DA" : INK,
        fontFamily: SERIF,
        fontSize: 28,
        lineHeight: 1.28,
        boxShadow: "0 12px 32px rgba(28,26,23,0.12)",
        border: dark
          ? "1px solid rgba(242,232,218,0.12)"
          : "1px solid rgba(28,26,23,0.08)",
        opacity: Math.min(fadeIn, fadeOut),
        translate: `0px ${interpolate(frame, [0.18 * fps, 0.5 * fps], [10, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.spring({ damping: 16, stiffness: 140 }),
        })}px`,
      }}
    >
      <span style={{ color: VERDIGRIS, marginRight: 10 }}>●</span>
      {label}
    </div>
  );
};
