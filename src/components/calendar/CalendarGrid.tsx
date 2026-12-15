"use client";

import React from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import type { FollowUpWithRelations } from "@/types/database";

export interface CalendarEventItem {
  id: string;
  title: string;
  start: string;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  extendedProps: { followUp: FollowUpWithRelations };
}

export default function CalendarGrid({
  events,
  onDateSelect,
  onEventSelect,
}: {
  events: CalendarEventItem[];
  onDateSelect: (dateStr: string) => void;
  onEventSelect: (followUp: FollowUpWithRelations) => void;
}) {
  return (
    <FullCalendar
      plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
      initialView="dayGridMonth"
      headerToolbar={{
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
      }}
      buttonText={{
        today: "Today",
        month: "Month",
        week: "Week",
        day: "Day",
        list: "Agenda",
      }}
      dayMaxEventRows={3}
      height="auto"
      events={events}
      dateClick={(info) => onDateSelect(info.dateStr)}
      eventClick={(info) => {
        const fu = info.event.extendedProps.followUp as FollowUpWithRelations;
        onEventSelect(fu);
      }}
    />
  );
}
