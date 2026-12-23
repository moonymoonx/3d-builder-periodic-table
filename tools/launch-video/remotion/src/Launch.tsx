import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { EndCard } from "./EndCard";
import { KineticTitle } from "./KineticTitle";
import { LowerThird } from "./LowerThird";
import { ProductShot } from "./ProductShot";
import { PAPER } from "./theme";

export const Launch: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      <Audio src={staticFile("soundtrack.wav")} premountFor={fps} />

      <Sequence name="Hook type" durationInFrames={Math.round(1.8 * fps)} premountFor={fps}>
        <KineticTitle kicker="Periodic Table" line1="118 elements." line2="Finally alive." />
      </Sequence>

      <Sequence
        name="Living table"
        from={Math.round(1.8 * fps)}
        durationInFrames={Math.round(4.2 * fps)}
        premountFor={fps}
      >
        <ProductShot
          src="table.mp4"
          kind="browser"
          trimBefore={Math.round(0.15 * fps)}
          zoomFrom={1.0}
          zoomTo={1.0}
        />
      </Sequence>

      <Sequence
        name="Lenses"
        from={Math.round(6.0 * fps)}
        durationInFrames={Math.round(6.0 * fps)}
        premountFor={fps}
      >
        <ProductShot
          src="lenses.mp4"
          kind="browser"
          trimBefore={Math.round(1.15 * fps)}
          playbackRate={1.32}
          zoomFrom={1.0}
          zoomTo={1.0}
          enter={false}
        />
        <LowerThird label="Solid, liquid, gas — then heft" />
      </Sequence>

      <Sequence
        name="Iron card"
        from={Math.round(12.0 * fps)}
        durationInFrames={Math.round(0.9 * fps)}
        premountFor={fps}
      >
        <ProductShot src="forge.mp4" kind="browser" zoomFrom={1.0} zoomTo={1.0} enter={false} />
      </Sequence>

      <Sequence
        name="Forge"
        from={Math.round(12.9 * fps)}
        durationInFrames={Math.round(8.3 * fps)}
        premountFor={fps}
      >
        <ProductShot
          src="forge.mp4"
          kind="browser"
          trimBefore={Math.round(2.15 * fps)}
          playbackRate={1.38}
          zoomFrom={1.0}
          zoomTo={1.0}
          enter={false}
        />
        <LowerThird label="Heat it" dark />
      </Sequence>

      <Sequence
        name="Atom"
        from={Math.round(21.2 * fps)}
        durationInFrames={Math.round(7.8 * fps)}
        premountFor={fps}
      >
        <ProductShot src="atom.mp4" kind="browser" zoomFrom={1.0} zoomTo={1.0} enter={false} />
        <LowerThird label="Inside the atom" />
      </Sequence>

      <Sequence
        name="Patterns"
        from={Math.round(29.0 * fps)}
        durationInFrames={Math.round(2.1 * fps)}
        premountFor={fps}
      >
        <ProductShot src="patterns.mp4" kind="browser" zoomFrom={1.0} zoomTo={1.0} enter={false} />
        <LowerThird label="Patterns across the table" />
      </Sequence>

      <Sequence
        name="Compare"
        from={Math.round(31.1 * fps)}
        durationInFrames={Math.round(1.8 * fps)}
        premountFor={fps}
      >
        <ProductShot src="compare.mp4" kind="browser" zoomFrom={1.0} zoomTo={1.0} enter={false} />
        <LowerThird label="Side by side" />
      </Sequence>

      <Sequence
        name="Language"
        from={Math.round(32.9 * fps)}
        durationInFrames={Math.round(1.7 * fps)}
        premountFor={fps}
      >
        <ProductShot
          src="lang.mp4"
          kind="browser"
          trimBefore={Math.round(0.55 * fps)}
          zoomFrom={1.0}
          zoomTo={1.0}
          enter={false}
        />
        <LowerThird label="English ↔ Tiếng Việt" />
      </Sequence>

      <Sequence
        name="Phone"
        from={Math.round(34.6 * fps)}
        durationInFrames={Math.round(1.8 * fps)}
        premountFor={fps}
      >
        <ProductShot src="phone.mp4" kind="phone" enter={false} />
      </Sequence>

      <Sequence
        name="End card"
        from={Math.round(36.4 * fps)}
        durationInFrames={Math.round(4.6 * fps)}
        premountFor={fps}
      >
        <EndCard />
      </Sequence>
    </AbsoluteFill>
  );
};
