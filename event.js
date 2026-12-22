// The page's texts and addresses. This folder is a Git copy of github.com/JLRadford/laser-live, so commit and push after
// a change. GitHub then updates the page, which can take 10 to 20 minutes to reach viewers.
export const event = {
  title: "Ask the laser lab",
  intro: "Send a request and an AI model will try it with a laser and a single-photon camera in our lab, live on this page.",
  // Muse's usage policy says it isn't intended for under-18s. Only change this if you use another model.
  note: "You must be 18 or over to send a request. The AI's answers can be wrong.",
  // The video player's address. Leave it empty to hide the player.
  //   Cloudflare Stream:  https://customer-CODE.cloudflarestream.com/LIVE-INPUT-ID/iframe
  //   Twitch:             https://player.twitch.tv/?channel=YOUR-CHANNEL
  video: "",
  examples: [
    "What is the nearest thing in the scene?",
    "Scan the board of tiles. What pattern do the light ones make?",
    "How far is the round mirror from the wall?",
  ],
  // The picture below the form. Delete this part to leave it out.
  figure: {
    small: "figure-small.webp",
    full: "figure_remote_probing_schematic.png",
    caption: "Why we're trying this: nobody can steer a Mars rover or an untethered deep-sea robot in real time, so an AI agent on board could decide what to scan next.",
    // Read out to people who can't see the picture.
    description: "Drawing of a Mars rover and a deep-sea robot. Each scans the rocks around it with a laser and a single-photon camera, finds an object hidden from view through light that bounces off the rocks, and builds a 3D model on board.",
  },
};
