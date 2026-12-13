// Google blocks sign-in inside the built-in browsers of Instagram, Facebook, Snapchat etc.
// If the site is opened there, explain how to open it in the phone's real browser.
const ua = navigator.userAgent || "";
export const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|Snapchat|Line\/|musical_ly|BytedanceWebview|LinkedInApp|Twitter/i.test(ua);
const isAndroid = /Android/i.test(ua);
const isIOS = /iPhone|iPad|iPod/i.test(ua);
const appName = /Instagram/i.test(ua) ? "Instagram" : /FBAN|FBAV|FB_IAB/i.test(ua) ? "Facebook" : /Snapchat/i.test(ua) ? "Snapchat" : "this app";

export function showOpenInBrowser() {
  if (document.getElementById("inapp")) { document.getElementById("inapp").hidden = false; return; }
  const url = location.origin + location.pathname;
  const box = document.createElement("div");
  box.id = "inapp";
  box.className = "inapp";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.innerHTML = `
    <div class="inapp-card">
      <div class="big">🎄</div>
      <h3>Open in your browser</h3>
      <p>Google sign-in doesn't work inside ${appName}. Open this page in ${isIOS ? "Safari" : "Chrome"} to read your letter:</p>
      ${isAndroid ? `<a class="btn" id="inapp-chrome" href="intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end">Open in Chrome</a>` : ""}
      <ol class="inapp-steps">
        <li>Tap <b>⋯</b> ${isIOS ? "at the top right" : "at the top right"}</li>
        <li>Choose <b>${isIOS ? "Open in external browser" : "Open in Chrome / Open in browser"}</b></li>
      </ol>
      <button class="btn ghost" id="inapp-copy" type="button">Copy link</button>
      <p class="hint" id="inapp-copied" hidden>Link copied! Paste it in ${isIOS ? "Safari" : "Chrome"} 📋</p>
    </div>`;
  document.body.appendChild(box);
  box.querySelector("#inapp-copy").onclick = async () => {
    try { await navigator.clipboard.writeText(url); }
    catch {
      const t = document.createElement("textarea"); t.value = url; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch {} t.remove();
    }
    box.querySelector("#inapp-copied").hidden = false;
  };
}

if (IN_APP || new URLSearchParams(location.search).has("inapp")) {
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", showOpenInBrowser);
  else showOpenInBrowser();
}
