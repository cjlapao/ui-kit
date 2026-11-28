import { Terminal } from "@cjlapao/ui-kit";

const BUILD =
  "\x1b[36m$ npm run build\x1b[0m\r\n" +
  "\r\n" +
  "\x1b[32m✓ TypeScript checked\r\n✓ Assets bundled\x1b[0m\r\n" +
  "\x1b[33mBuild completed in 1.24s\x1b[0m\r\n";

/**
 * A build log nobody can type into. `readOnly` is xterm's own `disableStdin`, so the
 * cursor still blinks and the box still takes focus — it just never answers. The
 * transcript is written once, at mount; a log that keeps arriving would come through
 * `ref.current.write()` instead, which is the only way in after mount.
 */
export default function ReadOnlyOutput() {
  return (
    <Terminal
      height={200}
      readOnly
      ariaLabel="Build output"
      initialData={BUILD}
      padding="sm"
    />
  );
}
