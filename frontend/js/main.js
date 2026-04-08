import { socket, listenToNewEvents, listenToUpdatedEvents, listenToDeletedEvents } from "./socket.js";

let currentUser;

// Shared authentication check
async function checkAuth(allowedRoles = []) {
  try {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    if (!res.ok) {
      window.location.href = "login.html";
      return null;
    }
    const user = await res.json();
    if (!user || !allowedRoles.includes(user.role.toLowerCase())) {
      if (user.role.toLowerCase() === "admin") window.location.href = "admin.html";
      else window.location.href = "index.html";
      return null;
    }
    return user;
  } catch (err) {
    console.error("Auth check failed:", err);
    window.location.href = "login.html";
    return null;
  }
}

// Initialize worker page
document.addEventListener("DOMContentLoaded", async () => {
  currentUser = await checkAuth(["worker"]);
  if (!currentUser) return;

  // Logout button
  const logoutBtn = document.getElementById("logoutBtn");
  logoutBtn.addEventListener("click", async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      if (res.ok) window.location.href = "login.html";
    } catch (err) {
      console.error(err);
      alert("Logout failed");
    }
  });

  initWorkerCalendar(currentUser);
});

// Initialize FullCalendar for worker (read-only)
function initWorkerCalendar(user) {
  const calendarEl = document.getElementById("calendar");
  const calendar = new FullCalendar.Calendar(calendarEl, {
    headerToolbar: {
      left: 'title',
      right: 'today prev,next dayGridMonth,timeGridWeek,timeGridDay'
    },
    locale: 'nl',
    allDaySlot: false,
    initialView: "timeGridWeek",
    editable: true,
    droppable: false,
    nowIndicator: true,
    slotMinTime: "08:00:00",
    slotMaxTime: "17:00:00",
    slotDuration: '00:15:00',
    slotLabelInterval: '01:00',
    hiddenDays: [0,6],
    selectable: true,
    expandRows: true,
    eventSources: [
      {
        url: "/api/events",
        method: "GET",
        //extraParams: { assigned_user_id: user.id }, // optional filter by worker
        failure() { alert("Failed to fetch events"); }
      }
    ]
  });
  calendar.render();

  // Socket.io live updates
  listenToNewEvents(calendar);
  listenToUpdatedEvents(calendar);
  listenToDeletedEvents(calendar);
}
