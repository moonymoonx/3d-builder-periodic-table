import {
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CARD, INK, SERIF, VERDIGRIS } from "./theme";

export const LowerThird: React.FC<{
  readonly label: string;
  readonly dark?: boolean;
}> = ({ label, dark = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        left: 170,
        bottom: 16,
        padding: "10px 18px",
        borderRadius: 999,
        backgroundColor: dark ? "rgba(21,16,12,0.78)" : CARD,
        color: dark ? "#F2E8DA" : INK,
        fontFamily: SERIF,
        fontSize: 22,
        boxShadow: "0 10px 30px rgba(28,26,23,0.12)",
        border: dark
          ? "1px solid rgba(242,232,218,0.12)"
          : "1px solid rgba(28,26,23,0.08)",
        opacity: interpolate(frame, [0.12 * fps, 0.42 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        translate: `0px ${interpolate(frame, [0.12 * fps, 0.48 * fps], [12, 0], {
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
