import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { BreadcrumbItemType } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Route segment to readable name mapping
const routeNames: Record<string, string> = {
  dashboard: "Dashboard",
  overview: "Overview",
  analytics: "Analytics",
  patients: "Patients",
  records: "Patient Records",
  appointments: "Appointments",
  calendar: "Calendar",
  billing: "Billing",
  tasks: "Tasks",
  pharmacy: "Pharmacy",
  reports: "Reports",
  staff: "Staff Management",
  history: "Patient History",
  lab: "Lab Reports",
  prescriptions: "Prescriptions",
};

export const generateBreadcrumbs: (path: string) => BreadcrumbItemType[] = (path: string) => {
  const segments = path.split("/").filter(Boolean);
  const breadcrumbs: BreadcrumbItemType[] = [];

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const href = "/" + segments.slice(0, i + 1).join("/");
    const name =
      routeNames[segment] ||
      segment.charAt(0).toUpperCase() + segment.slice(1);

    breadcrumbs.push({
      name,
      href,
      isLast: i === segments.length - 1,
    });
  }

  return breadcrumbs;
};
