// Comments on every post. Markup hook: <section class="cm" id="comments" data-post="KEY">. API: worker/participants/comments.js.
// Visitors add a name and pass Turnstile; members signed in at /account/ comment under their profile.
(function () {
  var box = document.querySelector(".cm[data-post]");
  if (!box) return;
  var API = "https://30p30d-participants.malgordonperth.workers.dev", SITEKEY = "0x4AAAAAAGF6g2TF2JRMYtWo", KEY = "l30-session";
  var post = box.getAttribute("data-post"), me = null, widget = null, asked = false;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function session() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function call(path, body) {
    var h = {}, s = session();
    if (s) h.Authorization = "Bearer " + s;
    if (body) h["Content-Type"] = "application/json";
    return fetch(API + path, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, data: d }; }); })
      .catch(function () { return { ok: false, data: { error: "Network problem. Try again." } }; });
  }
  function when(sec) {
    return new Date(sec * 1000).toLocaleString("en-AU", { timeZone: "Australia/Perth", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) + " AWST";
  }
  function item(c) {
    var li = el("li", "cm__item"), meta = el("p", "cm__meta"), name;
    li.id = "comment-" + c.id;
    if (c.username) { name = el("a", "cm__name", c.name); name.href = "/u/" + encodeURIComponent(c.username) + "/"; }
    else name = el("span", "cm__name", c.name);
    meta.appendChild(name);
    if (c.username) meta.appendChild(el("span", "cm__maker", "Maker"));
    var t = el("time", "cm__time", when(c.created_at)); t.dateTime = new Date(c.created_at * 1000).toISOString();
    meta.appendChild(t); li.appendChild(meta); li.appendChild(el("p", "cm__body", c.body));
    return li;
  }

  var title = box.querySelector("h2"), count = 0;
  function setCount(n) { count = n; title.textContent = n ? "Comments (" + n + ")" : "Comments"; }
  var lead = el("p", "cm__lead", "What did you think? Feedback is welcome."), list = el("ul", "cm__list");
  list.hidden = true;
  var form = el("form", "cm__form"); form.id = "comment-form"; form.noValidate = true;
  form.innerHTML = '<p class="cm__as" hidden></p>' +
    '<div class="cm__field" data-guest><label for="cm-name">Name</label><input type="text" id="cm-name" maxlength="60" autocomplete="name" required></div>' +
    '<div class="cm__field"><label for="cm-body">Comment</label><textarea id="cm-body" maxlength="2000" required></textarea></div>' +
    '<div data-check data-guest></div><button type="submit" class="l30-btn l30-btn--secondary">Post comment</button>';
  var msg = el("p", "cm__msg"); msg.setAttribute("role", "status"); msg.setAttribute("aria-live", "polite"); form.appendChild(msg);
  box.appendChild(lead); box.appendChild(list); box.appendChild(form);
  var nameEl = form.querySelector("#cm-name"), bodyEl = form.querySelector("#cm-body"), btn = form.querySelector("button"), as = form.querySelector(".cm__as");
  function say(t, err) { msg.textContent = t; msg.className = "cm__msg" + (err ? " cm__msg--err" : ""); }

  function who() {
    form.querySelectorAll("[data-guest]").forEach(function (n) { n.hidden = !!me; });
    as.hidden = !me; as.textContent = me ? "Commenting as " + me.name : "";
  }
  function check() { // the spam check loads only when a visitor starts the form
    if (me || asked) return;
    asked = true;
    window.l30CommentCheck = function () { widget = window.turnstile.render(form.querySelector("[data-check]"), { sitekey: SITEKEY }); };
    if (window.turnstile) return window.l30CommentCheck();
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=l30CommentCheck&render=explicit"; s.async = true;
    s.onerror = function () { asked = false; say("The spam check didn't load. Try again.", true); };
    document.head.appendChild(s);
  }
  form.addEventListener("focusin", check);

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = nameEl.value.trim(), body = bodyEl.value.trim(), token = "";
    if (!me && !name) { say("Add your name.", true); return nameEl.focus(); }
    if (body.length < 2) { say("Write a comment first.", true); return bodyEl.focus(); }
    if (!me) {
      check();
      token = widget !== null && window.turnstile ? window.turnstile.getResponse(widget) : "";
      if (!token) return say("Finish the spam check, then post again.", true);
    }
    btn.disabled = true; btn.textContent = "Posting";
    call("/api/comments", { post: post, name: name, body: body, token: token }).then(function (r) {
      btn.disabled = false; btn.textContent = "Post comment";
      if (widget !== null && window.turnstile) window.turnstile.reset(widget);
      if (!r.ok) {
        if (r.data.signed_out) { try { localStorage.removeItem(KEY); } catch (e) {} me = null; who(); check(); }
        return say(r.data.error || "That didn't send. Try again.", true);
      }
      list.appendChild(item(r.data.comment)); list.hidden = false; setCount(count + 1);
      bodyEl.value = ""; say("Thanks, your comment is up.");
      if (window.track) window.track("comment_posted", { post: post });
    });
  });

  who();
  call("/api/public/comments?post=" + encodeURIComponent(post)).then(function (r) {
    if (!r.ok) { lead.textContent = "Comments could not be loaded. Refresh to try again."; return; }
    me = r.data.me; who();
    r.data.comments.forEach(function (c) { list.appendChild(item(c)); });
    list.hidden = !r.data.comments.length; setCount(r.data.comments.length);
    if (/^#comment/.test(location.hash)) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  });
})();
