import { redirect } from "next/navigation";

function AppointmentsPage() {
  redirect("/dashboard/appointments/consultation");
}

export default AppointmentsPage;
