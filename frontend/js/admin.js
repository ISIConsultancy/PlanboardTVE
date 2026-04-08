import { socket, listenToNewEvents, listenToUpdatedEvents, listenToDeletedEvents } from "./socket.js";

let calendar;
let allUnplannedLines = [];
let currentEvent = null;

/* -------------------- UTILS -------------------- */
function planTimeToMs(planTime) {
  const [h, m, s] = planTime.split(":").map(Number);
  return ((h * 60 + m) * 60 + s) * 1000;
}

function msToPlanTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function addPlanTime(startISO, planTime) {
  return new Date(new Date(startISO).getTime() + planTimeToMs(planTime)).toISOString();
}

/* -------------------- SIDEBAR -------------------- */
async function loadUnplannedLines() {
  try {
    const res = await fetch("/api/planninglines", { credentials: "include" });
    const lines = await res.json();
    allUnplannedLines = lines.filter(l => !l.start_time);
    renderSidebarLines();
  } catch (err) {
    console.error("Failed to load planning lines:", err);
  }
}

function renderSidebarLines(filters = {}) {
  const container = document.getElementById("unplannedOrders");
  container.innerHTML = "";

  allUnplannedLines
    .filter(line => {
      if (filters.device && line.device !== filters.device) return false;
      if (filters.employee && line.employee !== filters.employee) return false;
      return true;
    })
    .forEach(line => {
      const div = document.createElement("div");
      div.className = "fc-event";
      div.innerText = `${line.order_number} - ${line.customer_name}`;

      div.dataset.planningId = line.planning_id;
      div.dataset.planTime = line.plan_time || "00:20:00";
      div.dataset.color = line.b_color || "#3788d8";
      div.dataset.device = line.device;
      div.dataset.notes = line.notes;
      div.dataset.employee = line.employee || "";

      div.style.backgroundColor = div.dataset.color;
      div.style.borderColor = div.dataset.color;
      div.style.color = "#fff";

      container.appendChild(div);
    });

  // Make sidebar events draggable
  new FullCalendar.Draggable(container, {
    itemSelector: ".fc-event",
    eventData: el => ({
      id: el.dataset.planningId,
      title: el.innerText,
      duration: planTimeToMs(el.dataset.planTime),
      backgroundColor: el.dataset.color,
      borderColor: el.dataset.color,
      extendedProps: {
        plan_time: el.dataset.planTime,
        device: el.dataset.device,
        notes: el.dataset.notes,
        employee: el.dataset.employee
      }
    })
  });

  // Click sidebar event → modal
  container.querySelectorAll(".fc-event").forEach(el => {
    el.addEventListener("click", () => {
      const sidebarEvent = {
        id: el.dataset.planningId,
        title: el.innerText,
        backgroundColor: el.dataset.color,
        borderColor: el.dataset.color,
        extendedProps: {
          plan_time: el.dataset.planTime,
          device: el.dataset.device,
          notes: el.dataset.notes,
          employee: el.dataset.employee || ""
        },
        remove: () => el.remove()
      };
      showEventModal(sidebarEvent, true);
    });
  });
}

/* -------------------- CALENDAR -------------------- */
function initCalendar() {
  const calendarEl = document.getElementById("calendar");

  calendar = new FullCalendar.Calendar(calendarEl, {
    headerToolbar: {
      left: "title",
      right: "today prev,next dayGridMonth,timeGridWeek,timeGridDay"
    },
    locale: "nl",
    initialView: "timeGridWeek",
    editable: true,
    droppable: true,
    nowIndicator: true,
    hiddenDays: [0, 6],
    slotMinTime: "08:00:00",
    slotMaxTime: "17:00:00",
    slotDuration: "00:15:00",
    allDaySlot: false,
    expandRows: true,

    eventAllow(dropInfo) {
      const startH = dropInfo.start.getHours();
      const endH = dropInfo.end ? dropInfo.end.getHours() : startH;
      return startH >= 8 && endH <= 17;
    },

    eventSources: [
      {
        url: "/api/planninglines",
        method: "GET",
        fetchOptions: { credentials: "include" },
        eventDataTransform(line) {
          if (!line.start_time) return null;

          if (line.plan_time && !line.end_time) {
            line.end_time = addPlanTime(line.start_time, line.plan_time);
          }

          return {
            id: line.planning_id,
            title: `${line.order_number} - ${line.customer_name}`,
            start: line.start_time,
            end: line.end_time,
            backgroundColor: line.b_color || "#3788d8",
            borderColor: line.b_color || "#3788d8",
            extendedProps: {
              plan_time: line.plan_time,
              device: line.device,
              notes: line.notes,
              employee: line.employee_id || ""
            }
          };
        }
      }
    ],

    eventReceive: async function(info) {
      const event = info.event;
      const start = event.start;
      const end =
        event.end ?? new Date(start.getTime() + planTimeToMs(event.extendedProps.plan_time));
      event.setEnd(end);

      try {
        const res = await fetch(`/api/planninglines/${event.id}`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            start_time: start.toISOString(),
            end_time: end.toISOString()
          })
        });
        if (!res.ok) throw new Error();

        const el = document.querySelector(`.fc-event[data-planning-id="${event.id}"]`);
        if (el) el.remove();
        allUnplannedLines = allUnplannedLines.filter(l => l.planning_id != event.id);
      } catch (err) {
        console.error(err);
        event.remove();
      }
    },

    eventDrop: async function(info) {
      try { await updateEventTime(info.event); } catch { info.revert(); }
    },

    eventResize: async function(info) {
      try { await updateEventTime(info.event); } catch { info.revert(); }
    },

    eventClick(info) {
      showEventModal(info.event, false);
    }
  });

  calendar.render();

  listenToNewEvents(calendar);
  listenToUpdatedEvents(calendar);
  listenToDeletedEvents(calendar);
}

/* -------------------- HELPERS -------------------- */
async function updateEventTime(event) {
  const duration = event.end - event.start;

  const res = await fetch(`/api/planninglines/${event.id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      start_time: event.start.toISOString(),
      end_time: event.end.toISOString(),
      plan_time: msToPlanTime(duration)
    })
  });
  if (!res.ok) throw new Error();
}

/* -------------------- MODAL LOGIC -------------------- */
const modal = document.getElementById("eventModal");
const modalDevice = document.getElementById("modalDevice");
const modalNotes = document.getElementById("modalNotes");
const modalColor = document.getElementById("modalColor");
const modalEmployee = document.getElementById("modalEmployee");
const modalSave = document.getElementById("saveEventBtn");
const modalUnplan = document.getElementById("modalUnplanBtn");
const modalDelete = document.getElementById("modalDeleteBtn");

function showEventModal(event, isSidebar = false) {
  currentEvent = event;
  modal.dataset.isSidebar = isSidebar ? "true" : "false";

  modalDevice.value = event.extendedProps?.device || "";
  modalNotes.value = event.extendedProps?.notes || "";
  modalColor.value = event.backgroundColor || "#3788d8";
  modalEmployee.value = event.extendedProps?.employee || "";

  modal.classList.remove("hidden");
}

function closeModal() {
  currentEvent = null;
  modal.dataset.isSidebar = "false";
  modal.classList.add("hidden");
}

document.getElementById("closeModalBtn").onclick = closeModal;
document.getElementById("cancelModalBtn").onclick = closeModal;

modalSave.onclick = async () => {
  if (!currentEvent) return;

  if (modal.dataset.isSidebar === "true") {
    currentEvent.extendedProps.device = modalDevice.value;
    currentEvent.extendedProps.notes = modalNotes.value;
    currentEvent.extendedProps.employee = modalEmployee.value;
    currentEvent.backgroundColor = modalColor.value;
    currentEvent.borderColor = modalColor.value;
  } else {
    currentEvent.setExtendedProp("device", modalDevice.value);
    currentEvent.setExtendedProp("notes", modalNotes.value);
    currentEvent.setExtendedProp("employee", modalEmployee.value);
    currentEvent.setProp("backgroundColor", modalColor.value);
    currentEvent.setProp("borderColor", modalColor.value);
  }

  try {
    const res = await fetch(`/api/planninglines/${currentEvent.id}/fields`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        device: modalDevice.value,
        notes: modalNotes.value,
        b_color: modalColor.value,
        employee: modalEmployee.value
      })
    });
    if (!res.ok) throw new Error();
  } catch (err) {
    console.error(err);
    alert("Failed to save changes");
  }

  closeModal();
};

modalUnplan.onclick = async () => {
  if (!currentEvent) return;

  try {
    const res = await fetch(`/api/planninglines/${currentEvent.id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ start_time: null, end_time: null })
    });
    if (!res.ok) throw new Error();

    if (modal.dataset.isSidebar !== "true") currentEvent.remove();

    allUnplannedLines.push({
      planning_id: currentEvent.id,
      order_number: currentEvent.title.split(" - ")[0],
      customer_name: currentEvent.title.split(" - ")[1],
      plan_time: currentEvent.extendedProps?.plan_time,
      b_color: currentEvent.backgroundColor || "#3788d8",
      device: currentEvent.extendedProps?.device,
      notes: currentEvent.extendedProps?.notes,
      employee: currentEvent.extendedProps?.employee || ""
    });
    renderSidebarLines();
  } catch (err) {
    console.error(err);
    alert("Failed to unplan event");
  }

  closeModal();
};

modalDelete.onclick = async () => {
  if (!currentEvent) return;
  if (!confirm("Are you sure you want to delete this order?")) return;

  try {
    const res = await fetch(`/api/planninglines/${currentEvent.id}`, {
      method: "DELETE",
      credentials: "include"
    });
    if (!res.ok) throw new Error();

    if (modal.dataset.isSidebar === "true") {
      allUnplannedLines = allUnplannedLines.filter(l => l.planning_id != currentEvent.id);
      renderSidebarLines();
    } else {
      currentEvent.remove();
    }
  } catch (err) {
    console.error(err);
    alert("Failed to delete event");
  }

  closeModal();
};

/* -------------------- FILTER LOGIC -------------------- */
const filterDevice = document.getElementById("filterDevice");
const filterEmployee = document.getElementById("filterEmployee");

function applyFilters() {
  const filters = {
    device: filterDevice.value,
    employee: filterEmployee.value
  };

  // Sidebar
  renderSidebarLines(filters);

  // Calendar
  if (calendar) {
    calendar.getEvents().forEach(event => {
      const matchDevice = !filters.device || event.extendedProps.device === filters.device;
      const matchEmployee = !filters.employee || event.extendedProps.employee === filters.employee;
      event.setProp("display", matchDevice && matchEmployee ? "auto" : "none");
    });
  }
}

filterDevice.addEventListener("change", applyFilters);
filterEmployee.addEventListener("change", applyFilters);

/* -------------------- INIT -------------------- */
document.addEventListener("DOMContentLoaded", async () => {
  await loadUnplannedLines();
  initCalendar();

    const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      window.location.href = "login.html";
    });
  }
});
