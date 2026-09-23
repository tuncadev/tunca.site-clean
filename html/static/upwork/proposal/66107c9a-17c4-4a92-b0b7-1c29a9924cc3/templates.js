// Each storefront has its own art-directed colours. Shared mixing keeps every
// selection coordinated across body, panels, text, borders, and both modes.
function mix(foreground, background, weight) {
  const channels = [1, 3, 5].map((offset) => {
    const front = parseInt(foreground.slice(offset, offset + 2), 16);
    const back = parseInt(background.slice(offset, offset + 2), 16);
    return Math.round(front * weight + back * (1 - weight))
      .toString(16)
      .padStart(2, "0");
  });
  return "#" + channels.join("");
}

function collection(paper, seeds) {
  return seeds.map(([name, light, dark]) => ({
    name,
    light,
    dark,
    tint: mix(light, paper, 0.24),
    deep: mix(light, "#121518", 0.35),
    surfaces: {
      light: {
        paper: mix(light, paper, 0.14),
        surface: mix(light, paper, 0.045),
        ink: mix(light, "#141818", 0.32),
        muted: mix(light, "#444a48", 0.58),
        line: mix(light, paper, 0.38),
      },
      dark: {
        paper: mix(light, "#0b0d10", 0.22),
        surface: mix(light, "#141719", 0.32),
        ink: mix(dark, "#ffffff", 0.2),
        muted: mix(dark, "#b4b8b6", 0.55),
        line: mix(dark, "#20252a", 0.35),
      },
    },
  }));
}

export const paletteCollections = {
  forme: collection("#fffdf5", [
    ["Olive wood", "#495635", "#c1cf97"],
    ["Walnut", "#694c3b", "#d9bba5"],
    ["Sandstone", "#796443", "#dcc69e"],
    ["Terracotta", "#984f3c", "#edb29e"],
    ["Linen", "#69665b", "#d2cec0"],
    ["Eucalyptus", "#4e6860", "#aed0bf"],
    ["Slate blue", "#4e6071", "#b4c7d7"],
    ["Charcoal oak", "#41443c", "#c9cdbf"],
  ]),
  field: collection("#f7faee", [
    ["Pine", "#245441", "#9fd3b6"],
    ["Trail orange", "#ad4923", "#ffb18d"],
    ["Alpine blue", "#245f80", "#95ceee"],
    ["Ranger khaki", "#68613a", "#d4ce98"],
    ["Oxblood", "#793b36", "#e6a69c"],
    ["Moss", "#526529", "#c3d994"],
    ["Summit navy", "#303f63", "#afbee7"],
    ["Basalt", "#434d4c", "#becfcc"],
  ]),
  skin: collection("#fff8fa", [
    ["Dusty rose", "#884f68", "#edb5cf"],
    ["Lavender", "#70578c", "#d4bdef"],
    ["Peach", "#a35943", "#ffc2a9"],
    ["Matcha", "#65723d", "#d1dea9"],
    ["Mulberry", "#7c3455", "#e9a6c4"],
    ["Powder blue", "#4d7185", "#b5dced"],
    ["Apricot", "#926222", "#f5d095"],
    ["Soft cocoa", "#78574d", "#dfbfb3"],
  ]),
  sunday: collection("#fff6e5", [
    ["Roasted clay", "#9a492f", "#f1af92"],
    ["Espresso", "#543c2e", "#d4b699"],
    ["Toffee", "#80571f", "#e6c084"],
    ["Coffee cherry", "#893e3e", "#e7ada6"],
    ["Diner green", "#3c6550", "#b4d2aa"],
    ["Butterscotch", "#866522", "#efd28c"],
    ["Blue enamel", "#3d5e74", "#a9cddd"],
    ["Burgundy", "#692d3e", "#dca4b6"],
  ]),
  mono: collection("#f5f9fc", [
    ["Cobalt", "#2854a0", "#aacbff"],
    ["Titanium", "#505d68", "#c3d1de"],
    ["Petrol", "#256c73", "#a0dce0"],
    ["Ultraviolet", "#6450a2", "#ccbeff"],
    ["Signal red", "#ab393b", "#ffadaf"],
    ["Circuit green", "#34704d", "#a0dfb9"],
    ["Midnight", "#303951", "#b4c1e2"],
    ["Copper", "#925639", "#edbea1"],
  ]),
};

export const templates = {
  v1: {
    brand: "forme",
    name: "Forme",
    category: "Furniture & objects",
    style: "Quiet, considered, tactile.",
    theme: "forme",
    color: 0,
    navigation: ["Furniture", "Lighting", "Objects"],
    number: "01",
    label: "A SPACE OF YOUR OWN",
    headline: "Good things.\nWorth keeping.",
    caption: "Objects for the everyday. Made to stay.",
    title: "Welcome home.",
    description:
      "Sign in for your saved pieces, orders, and a little inspiration.",
    registerTitle: "Make yourself at home.",
    registerDescription:
      "A place for your favourite pieces and everything to come.",
    resetTitle: "Let’s get you back in.",
    product: "The Curve chair",
    productDetail: "Solid ash · Natural finish",
    footer: "Fewer things. Better things.",
  },
  v2: {
    brand: "FIELD / WORK",
    name: "Fieldwork",
    category: "Outdoor equipment",
    style: "Utility, fresh air, room to move.",
    theme: "field",
    color: 0,
    navigation: ["Equipment", "Apparel", "Field notes"],
    number: "02",
    label: "LESS SCROLLING. MORE WANDERING.",
    headline: "Out there\nis the point.",
    caption: "Good gear. A clear head. No fixed destination.",
    title: "Back for more?",
    description: "Your next good day outside starts here.",
    registerTitle: "Find your way out.",
    registerDescription:
      "Keep your kit, orders, and next adventures in one place.",
    resetTitle: "Lost your bearings?",
    product: "The weekender pack",
    productDetail: "Built for the long way home",
    footer: "Equipment for getting out.",
  },
  v3: {
    brand: "OTHER / SKIN",
    name: "Other Skin",
    category: "Everyday skincare",
    style: "Confident type. Nothing extra.",
    theme: "skin",
    color: 0,
    navigation: ["The essentials", "Our approach", "Ingredients"],
    number: "03",
    label: "GOOD SKIN. YOUR WAY.",
    headline: "Less routine.\nMore you.",
    caption: "Everyday care, without the overthinking.",
    title: "Hello again.",
    description: "Your essentials. Your orders. All right here.",
    registerTitle: "A fresh start.",
    registerDescription:
      "A few good essentials. A routine that feels like you.",
    resetTitle: "A little reset.",
    product: "Daily essentials / 01—03",
    productDetail: "Cleanse. Hydrate. Get on with your day.",
    footer: "Care, without complication.",
  },
  v4: {
    brand: "SUNDAY\nSUPPLY",
    name: "Sunday Supply",
    category: "Coffee & slow mornings",
    style: "Warm paper and a familiar counter.",
    theme: "sunday",
    color: 0,
    navigation: ["Coffee", "Brewing", "Our story"],
    number: "04",
    label: "THERE’S ALWAYS TIME FOR A GOOD CUP.",
    headline: "Your usual?\nComing right up.",
    caption: "A small ritual. A very good start.",
    title: "Good to see you.",
    description:
      "Sign in to reorder your favourites and keep the good mornings coming.",
    registerTitle: "Pull up a chair.",
    registerDescription:
      "Find your favourite roast. We’ll remember it next time.",
    resetTitle: "Fresh start?",
    product: "House blend / No. 04",
    productDetail: "Chocolate · Caramel · A little sunshine",
    footer: "Roasted with care. Brewed at home.",
  },
  v5: {
    brand: "MONO—",
    name: "Mono",
    category: "Sound & listening",
    style: "Precise, functional, beautifully quiet.",
    theme: "mono",
    color: 0,
    navigation: ["Headphones", "Speakers", "Journal"],
    number: "05",
    label: "LESS NOISE. MORE MUSIC.",
    headline: "A moment.\nJust for you.",
    caption: "Make room for the things you want to hear.",
    title: "You’re in the right place.",
    description: "Sign in to manage your orders and registered products.",
    registerTitle: "Make the connection.",
    registerDescription:
      "Your products, order history, and support in one place.",
    resetTitle: "Reconnect.",
    product: "H—01 / Wireless headphones",
    productDetail: "Considered design. Uncompromising sound.",
    footer: "Designed around listening.",
  },
};
