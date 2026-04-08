import { io } from "https://cdn.socket.io/4.6.1/socket.io.esm.min.js";

export const socket = io("http://localhost:5000");

// Functions to connect events to FullCalendar
export function listenToNewEvents(calendar) {
  socket.on("newEvent", (event) => {
    calendar.addEvent(event);
  });
}

export function listenToUpdatedEvents(calendar) {
  socket.on("updateEvent", (event) => {
    const calEvent = calendar.getEventById(event.id);
    if (calEvent) {
      calEvent.setProp("title", event.title);
      calEvent.setStart(event.start_time);
      calEvent.setEnd(event.end_time);
      calEvent.setProp("color", event.color);
      calEvent.setExtendedProp("device", event.device);
      calEvent.setExtendedProp("notes", event.notes);
      calEvent.setExtendedProp("assigned_user_id", event.assigned_user_id);
    }
  });
}

export function listenToDeletedEvents(calendar) {
  socket.on("deleteEvent", (id) => {
    const calEvent = calendar.getEventById(id);
    if (calEvent) calEvent.remove();
  });
}
