import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CARD, INK, PAPER } from "./theme";

type FrameKind = "browser" | "full" | "phone";

export const ProductShot: React.FC<{
  readonly src: string;
  readonly kind?: FrameKind;
  readonly trimBefore?: number;
  readonly playbackRate?: number;
  readonly zoomFrom?: number;
  readonly zoomTo?: number;
  readonly enter?: boolean;
}> = ({
  src,
  kind = "browser",
  trimBefore = 0,
  playbackRate = 1,
  zoomFrom = 1.0,
  zoomTo = 1.0,
  enter: doEnter = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const zoom = interpolate(frame, [0, durationInFrames], [zoomFrom, zoomTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const enter = doEnter
    ? interpolate(frame, [0, 0.32 * fps], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.spring({ damping: 18, stiffness: 130 }),
      })
    : 1;
  const rise = doEnter
    ? interpolate(frame, [0, 0.36 * fps], [14, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.spring({ damping: 18, stiffness: 140 }),
      })
    : 0;

  if (kind === "full") {
    return (
      <AbsoluteFill style={{ backgroundColor: PAPER, overflow: "hidden" }}>
        <Video
          src={staticFile(src)}
          trimBefore={trimBefore}
          playbackRate={playbackRate}
          premountFor={fps}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            scale: zoom,
            opacity: enter,
          }}
        />
      </AbsoluteFill>
    );
  }

  if (kind === "phone") {
    const phoneScale = interpolate(frame, [0, 0.48 * fps], [0.94, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.spring({ damping: 16, stiffness: 140 }),
    });
    return (
      <AbsoluteFill
        style={{
          backgroundColor: PAPER,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div
          style={{
            width: 390,
            height: 844,
            borderRadius: 46,
            overflow: "hidden",
            backgroundColor: CARD,
            boxShadow:
              "0 36px 90px rgba(28,26,23,0.20), 0 2px 0 rgba(255,255,255,0.55) inset",
            border: "11px solid #1C1A17",
            scale: phoneScale * 1.08,
            opacity: enter,
          }}
        >
          <Video
            src={staticFile(src)}
            trimBefore={trimBefore}
            playbackRate={playbackRate}
            premountFor={fps}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      </AbsoluteFill>
    );
  }

  const winW = 1580;
  const chromeH = 42;
  const viewH = Math.round((winW * 1080) / 1920);
  const winH = chromeH + viewH;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PAPER,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: winW,
          height: winH,
          borderRadius: 22,
          overflow: "hidden",
          backgroundColor: CARD,
          boxShadow:
            "0 32px 80px rgba(28,26,23,0.16), 0 2px 10px rgba(28,26,23,0.06)",
          opacity: enter,
          translate: `0px ${rise}px`,
        }}
      >
        <div
          style={{
            height: chromeH,
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "0 16px",
            backgroundColor: "#EFE8DA",
            borderBottom: "1px solid rgba(28,26,23,0.08)",
          }}
        >
          {["#E7B2A4", "#E6D3A1", "#B7CDB8"].map((c) => (
            <div
              key={c}
              style={{
                width: 10,
                height: 10,
                borderRadius: 99,
                backgroundColor: c,
              }}
            />
          ))}
          <div
            style={{
              marginLeft: 12,
              flex: 1,
              height: 24,
              borderRadius: 99,
              backgroundColor: CARD,
              color: INK,
              fontFamily: '"Noto Sans", system-ui, sans-serif',
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              padding: "0 12px",
              opacity: 0.72,
            }}
          >
            periodic table · porcelain & ink
          </div>
        </div>
        <div style={{ height: viewH, overflow: "hidden" }}>
          <Video
            src={staticFile(src)}
            trimBefore={trimBefore}
            playbackRate={playbackRate}
            premountFor={fps}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              scale: zoom,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
