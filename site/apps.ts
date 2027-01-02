// Apps that people can get today (on the App Store, or a Mac build that
// downloads from the app's own site), plus apps the owner asks to list before
// they reach the App Store. See docs/product-design.md#apps-and-games.
const store = (id: string) =>
  `https://apps.apple.com/app/apple-store/id${id}?pt=118014956&ct=danilop-net-apps&mt=8`;

export interface App {
  id: string;
  name: string;
  kind: "App" | "Game";
  caption: string;
  tags: ("game" | "iphone" | "mac")[];
  site: string;
  summary: string;
  devices: string;
  brew?: string;
  store?: string;
  // false until the app has a real screenshot: the card shows its icon.
  shot?: false;
}

export const apps: App[] = [
  {
    id: "walkalong",
    name: "Walkalong",
    kind: "App",
    caption: "City tours",
    tags: ["iphone", "mac"],
    site: "https://walkalong.danilop.net/",
    summary:
      "Draw a walk on the map or pick one. A guide tells you the stories of the places you pass.",
    devices:
      "iPhone, iPad and Apple Watch on the App Store, free with optional tips. On the Mac, download it from its site or install it with Homebrew:",
    brew: "brew install --cask danilop/tap/walkalong",
    store: store("6837929834"),
  },
  {
    id: "maze-explorer",
    name: "Maze Explorer",
    kind: "Game",
    caption: "Maze adventure",
    tags: ["game", "iphone", "mac"],
    site: "https://maze.danilop.net/",
    summary:
      "A cozy maze adventure with no combat. On each floor you explore a new maze by torchlight to find the key that opens the hatch to the next floor.",
    devices:
      "iPhone and iPad on the App Store, free with in-app purchases. On the Mac, download it from its site or install it with Homebrew:",
    brew: "brew install --cask danilop/tap/maze-explorer",
    store: store("1604594208"),
  },
  {
    id: "litemind",
    name: "LiteMind",
    kind: "App",
    caption: "Private AI",
    tags: ["iphone", "mac"],
    site: "https://litemind.danilop.net/",
    summary:
      "A private AI assistant that runs on your own device and works offline.",
    devices:
      "iPhone and iPad on the App Store, free. On the Mac, download it from its site or install it with Homebrew:",
    brew: "brew install --cask danilop/tap/litemind",
    store: store("6837466671"),
  },
  {
    id: "pinsharp",
    name: "Pinsharp",
    kind: "App",
    caption: "Sharper photos",
    tags: ["mac"],
    site: "https://pinsharp.danilop.net/",
    summary: "Makes small or blurred photos larger and sharper, on your Mac.",
    devices:
      "Free, for Macs with Apple silicon and macOS 27 or later. Download it from its site or install it with Homebrew:",
    brew: "brew install --cask danilop/tap/pinsharp",
  },
  {
    id: "crewdash",
    name: "Crewdash",
    kind: "App",
    caption: "Claude Code dashboard",
    tags: ["mac"],
    site: "https://crewdash.danilop.net/",
    summary:
      "For the Claude Code command-line tool. Shows which of your sessions needs you, with one key per session, on screen or on a Waveshare MK20 keyboard.",
    devices:
      "Free, for macOS 14 or later. Coming soon to the Mac App Store. Download it from its site or install it with Homebrew:",
    brew: "brew install --cask danilop/tap/crewdash",
  },
  {
    id: "glances",
    name: "Glances",
    kind: "App",
    caption: "Little screens",
    tags: ["iphone"],
    site: "https://glances.danilop.net/",
    summary:
      "Small screens for your desk or shelf. They show the time and the weather in a style you pick on your iPhone.",
    devices:
      "Free, for iPhone. Coming soon to the App Store. The screens are sold separately and need the Glances firmware, which you install once from a computer.",
  },
  {
    id: "fresh-ears",
    name: "Fresh Ears",
    kind: "App",
    caption: "Hear your writing",
    tags: ["iphone", "mac"],
    site: "https://freshears.danilop.net/",
    summary:
      "Reads your writing aloud and highlights each sentence as it goes. Pause at any point and leave a note on the exact words.",
    devices:
      "For iPhone, iPad and Macs with Apple silicon. Not on the App Store yet.",
  },
  {
    id: "tellapage",
    name: "Tellapage",
    kind: "App",
    caption: "Paper books aloud",
    tags: ["iphone"],
    site: "https://tellapage.danilop.net/",
    summary:
      "Take photos of the pages of a paper book you own. Tellapage reads them aloud and marks each word on the photo as it is read.",
    devices: "For iPhone and iPad. Not on the App Store yet.",
  },
];
