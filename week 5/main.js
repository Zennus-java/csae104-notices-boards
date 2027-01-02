// Only logged-in visitors see the notices.
const user = JSON.parse(sessionStorage.getItem("user") || "null");

if (!user) {
  location.href = "splash.html";
} else {
  start(user);
}

function start(currentUser) {
  const listEl = document.querySelector("#list");
  const statusEl = document.querySelector("#status");
  const searchEl = document.querySelector("#search");
  const formEl = document.querySelector("#notice-form");
  let allNotices = []; // filled by loadNotices()

  // Greeting and Log out
  const hour = new Date().getHours();
  const timeOfDay = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  document.querySelector("#welcome").textContent = `${timeOfDay}, ${currentUser.name}!`;
  document.querySelector("#logout").addEventListener("click", () => {
    sessionStorage.removeItem("user");
    location.href = "splash.html";
  });

  // The notice form already knows your email
  formEl.elements.email.value = currentUser.email;

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  // Build one notice card (same markup as the Week 1 HTML)
  function createCard({ title, date, category, message }) {
    const article = document.createElement("article");
    article.className = "notice";

    const heading = document.createElement("h2");
    heading.textContent = title;

    const meta = document.createElement("p");
    meta.className = "meta";
    const time = document.createElement("time");
    time.dateTime = date;
    time.textContent = formatDate(date);
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = category;
    meta.append(time, " · ", tag);

    const body = document.createElement("p");
    body.textContent = message;

    article.append(heading, meta, body);
    return article;
  }

  function render(items) {
    listEl.innerHTML = ""; // clear the old list first
    statusEl.textContent = items.length === 0 ? "No notices match your search." : "";
    items.forEach((n) => listEl.appendChild(createCard(n)));
  }

  // Notices that match the search box (title or message)
  function currentMatches() {
    const text = searchEl.value.trim().toLowerCase();
    return allNotices.filter(
      (n) => n.title.toLowerCase().includes(text) || n.message.toLowerCase().includes(text)
    );
  }

  // Search as you type
  searchEl.addEventListener("input", () => render(currentMatches()));

  // Post a notice: add it to the top of the list (not saved after a reload)
  formEl.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(formEl);
    const nextId = Math.max(0, ...allNotices.map((n) => n.id)) + 1;
    const newNotice = {
      id: nextId,
      title: data.get("title"),
      date: data.get("date") || new Date().toISOString().slice(0, 10),
      category: capitalize(data.get("category")),
      message: data.get("message"),
    };
    allNotices = [newNotice, ...allNotices];
    searchEl.value = "";
    render(allNotices);
    formEl.reset();
    formEl.elements.email.value = currentUser.email;
    statusEl.textContent = "Notice posted. It will disappear when you reload, because nothing is saved yet.";
    document.querySelector("#notices").scrollIntoView();
  });

  // Week 5: load the notices with fetch, with loading and error messages
  async function loadNotices() {
    statusEl.textContent = "Loading...";
    try {
      const res = await fetch("notices.json");
      if (!res.ok) throw new Error(`Server answered ${res.status}`);
      const loaded = await res.json();
      allNotices = [...allNotices, ...loaded];
      render(currentMatches());
    } catch (err) {
      console.error(err);
      statusEl.textContent = "Sorry, the notices could not be loaded. ";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.textContent = "Try again";
      retry.addEventListener("click", loadNotices);
      statusEl.append(retry);
    }
  }

  loadNotices();
}