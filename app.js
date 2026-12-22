// Each check counts towards Cloudflare's free 100,000 requests a day, so this page checks no more often than it must.

import { event } from "./event.js";
import { queue } from "./queue.js";

const $ = (id) => document.getElementById(id);
const store = {
  get: () => { try { return JSON.parse(localStorage.getItem("request")); } catch { return null; } },
  set: (value) => { try { localStorage.setItem("request", JSON.stringify(value)); } catch {} },
};

document.title = $("title").textContent = event.title;
$("intro").textContent = event.intro;
$("note").textContent = event.note;
if (event.video && event.player) {
  // Every kind of YouTube link has the video's 11-character name in it.
  const name = event.video.match(/(?:[?&]v=|youtu\.be\/|\/(?:live|embed|video)\/)([\w-]{11})/)?.[1];
  // It starts by itself, because YouTube then turns ads off for a live stream. Browsers only allow that without sound.
  const video = new URL(name ? `https://www.youtube-nocookie.com/embed/${name}?autoplay=1&mute=1&playsinline=1` : event.video);
  // Twitch only plays on pages that name themselves, and it also only starts by itself without sound.
  if (video.hostname === "player.twitch.tv") {
    video.searchParams.set("parent", location.hostname);
    video.searchParams.set("muted", "true");
  }
  // Every Cloudflare Stream link starts with https://customer-....cloudflarestream.com/, and then the stream's ID.
  if (video.hostname.endsWith(".cloudflarestream.com")) {
    video.pathname = `${video.pathname.split("/")[1]}/iframe`;
    video.search = "?autoplay=true&muted=true";
  }
  $("video").src = video;
  $("video").hidden = false;
  document.body.className = "live";
} else if (event.video) {
  $("watch").href = event.video;
  $("watch").hidden = false;
}
if (event.figure) {
  const part = (name) => $("figure").querySelector(name);
  part("img").src = event.figure.small;
  part("img").alt = event.figure.description;
  part("span").textContent = event.figure.caption;
  part("a").href = event.figure.full;
  $("figure").hidden = false;
}
for (const example of event.examples) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "example";
  button.textContent = example;
  button.onclick = () => {
    $("text").value = example;
    $("text").dispatchEvent(new Event("input"));
    $("text").focus();
  };
  $("examples").append(button);
}

$("text").oninput = () => ($("count").textContent = `${$("text").value.length} / 300`);

const STAGES = {
  waiting: ["Waiting to be checked", "Someone in the lab will look at it soon."],
  running: ["Running now", "Watch it on the video."],
  done: ["Done", ""],
  failed: ["That one didn't work", ""],
  stopped: ["Stopped", ""],
  rejected: ["Not picked this time", "Try something else about the laser or the camera."],
};

let mine = store.get();
let timer;

function show(stage, detail, finished = false) {
  $("form").hidden = true;
  $("status").hidden = false;
  $("mine").textContent = mine.text;
  if ($("stage").textContent !== stage) $("stage").textContent = stage;
  if ($("detail").textContent !== detail) $("detail").textContent = detail;
  $("again").hidden = !finished;
}

// How is my request getting on?
async function check() {
  clearTimeout(timer);
  let wait = 15_000;
  if (!document.hidden) {
    try {
      const response = await fetch(`${queue}/api/prompts/${mine.id}`);
      if (response.status === 404) return reset();
      const { status, result, ahead } = await response.json();
      if (status === "running" || (status === "approved" && ahead < 2)) wait = 4000; // don't miss your turn
      if (status === "approved") {
        show("Approved", ahead === 0 ? "You're next." : `${ahead} ahead of you.`);
      } else {
        const [stage, detail] = STAGES[status];
        const finished = !["waiting", "running"].includes(status);
        show(stage, result || detail, finished);
        if (finished) return;
      }
    } catch {
      show("Reconnecting", "Your request is safe. Checking again shortly.");
    }
  }
  timer = setTimeout(check, wait);
}

// Can I send one? While requests are closed, keep looking, so nobody has to reload and lose the video.
async function checkOpen() {
  clearTimeout(timer);
  if (!document.hidden) {
    try {
      const { open } = await (await fetch(`${queue}/api/state`)).json();
      $("send").disabled = $("text").disabled = !open;
      $("error").textContent = open ? "" : "Requests are closed right now. You can send one here as soon as they open.";
      if (open) return;
    } catch {}
  }
  timer = setTimeout(checkOpen, 120_000);
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) mine ? check() : checkOpen();
});

function reset() {
  mine = null;
  store.set(null);
  $("status").hidden = true;
  $("form").hidden = false;
  return checkOpen();
}
$("again").onclick = async () => {
  await reset();
  $("text").value = "";
  $("text").dispatchEvent(new Event("input"));
  $("text").focus();
};

$("form").onsubmit = async (submit) => {
  submit.preventDefault();
  $("send").disabled = true;
  $("error").textContent = "";
  try {
    const text = $("text").value;
    const response = await fetch(`${queue}/api/prompts`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const answer = await response.json();
    if (!response.ok) throw new Error(answer.error);
    mine = { id: answer.id, text };
    store.set(mine);
    show(...STAGES.waiting);
    clearTimeout(timer);
    timer = setTimeout(check, 5000);
  } catch (error) {
    $("error").textContent = error instanceof TypeError ? "Couldn't send it. Check your connection and try again." : error.message;
  }
  $("send").disabled = false;
};

if (mine) check();
else checkOpen();
