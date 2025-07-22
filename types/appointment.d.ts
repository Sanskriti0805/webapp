import { Appointment } from "../src/lib/db/schema";

interface TimeSlot {
  time: string;
  isAvailable: boolean;
}

interface AppointmentWithPatient extends Appointment {
  patient?: {
    name: string;
    email: string;
    phone: string;
  };
}