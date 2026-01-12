export const statusOptions = [
  { label: "Pending", value: "pending", color: "#f59e0b" },
  { label: "Approved", value: "approved", color: "#10b981" },
  { label: "Postponed", value: "postponed", color: "#8b5cf6" },
  { label: "Rescheduled", value: "rescheduled", color: "#6366f1" },
  { label: "Cancelled", value: "cancelled", color: "#ef4444" },
];

export const carColors = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#84cc16",
];

export const getDaysInMonth = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  return { daysInMonth, startingDayOfWeek, year, month };
};

export const formatDateForPicker = (dateString) => {
  if (!dateString) return new Date();
  return new Date(dateString + "T00:00:00");
};

export const formatTimeForPicker = (timeString) => {
  if (!timeString) return new Date();

  const startTime = timeString.split("-")[0].trim();
  const [hours, minutes] = startTime.split(":");

  const date = new Date();
  date.setHours(parseInt(hours), parseInt(minutes), 0, 0);

  return date;
};
