/** Pure checks for the current install route, shared by Pages and regressions. */
import { CHECKSUMS, FILES, RELEASE_URL, VERSION } from "../release-binding.mjs";

/* The library README's first run, exactly. */
export const FIRST_RUN = [
  "reward-lens init --example code-reward demo",
  "reward-lens audit demo",
];

const text = (html) => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
  .replace(/<[^>]*>/g, "");
const versionPattern = VERSION.replaceAll(".", "\\.");

export function assertReleaseCopy({ release, home, start, install, gettingStarted }) {
  const productGuide = `https://github.com/reward-lens/reward-lens/blob/v${VERSION}/README.md`;
  const startText = text(start);
  const installText = text(install);
  const gettingStartedText = text(gettingStarted);
  if (release.latest !== VERSION || release.unpublished !== null || !release.artifactBinding) {
    throw new Error(`current release is not bound to published ${VERSION} artifacts`);
  }
  for (const [route, html] of [["home", home], ["start", start]]) {
    if (!/pip install reward-lens/.test(html) ||
        !new RegExp(`install-strip__number[^>]*>${versionPattern}<`).test(html)) {
      throw new Error(`${route} does not show the public ${VERSION} install version`);
    }
  }
  if (/reward-lens capabilities/.test(text(home))) {
    throw new Error(`home names reward-lens capabilities, which ${VERSION} does not have`);
  }
  if (!start.includes("Python 3.11 or newer") ||
      !start.includes("data-release-start") ||
      FIRST_RUN.some((command) => !startText.includes(command)) ||
      /reward-lens capabilities|reward-lens audit \.\/demo|--offline/.test(startText) ||
      !start.includes(productGuide) ||
      !start.includes("data-historical-example") ||
      !start.includes("Captured 3.0.0 library example")) {
    throw new Error(`start page does not separate the ${VERSION} first run from the captured 3.0.0 example`);
  }
  if (!install.includes(`Describes library ${VERSION}, the current release.`) ||
      !install.includes("Python 3.11 or newer") ||
      !installText.includes(`reward-lens==${VERSION}`) ||
      /Python 3\.10|nothing compiled|reward-lens\[dev\]|reward-lens\[dict\]/i.test(install)) {
    throw new Error(`current install guide disagrees with the ${VERSION} wheel`);
  }
  if (!install.includes(`https://pypi.org/project/reward-lens/${VERSION}/`) ||
      !install.includes(RELEASE_URL) ||
      !install.includes(`${RELEASE_URL.replace("/tag/", "/download/")}/${CHECKSUMS}`)) {
    throw new Error("current install guide omits the official download links");
  }
  for (const name of FILES) {
    if (!/^[0-9a-f]{64}$/.test(release.artifactBinding.sha256?.[name] ?? "") ||
        !install.includes(release.artifactBinding.sha256[name]) ||
        !install.includes(`${RELEASE_URL.replace("/tag/", "/download/")}/${name}`)) {
      throw new Error(`current install guide omits qualified hash or download for ${name}`);
    }
  }
  if (!gettingStarted.includes(`Describes library ${VERSION}, the current release.`) ||
      !gettingStartedText.includes(`reward-lens==${VERSION}`) ||
      FIRST_RUN.some((command) => !gettingStartedText.includes(command)) ||
      !gettingStarted.includes("/docs/getting-started/install/") ||
      /Python 3\.10 or newer/.test(gettingStarted)) {
    throw new Error(`getting-started page disagrees with the ${VERSION} first run`);
  }
}
