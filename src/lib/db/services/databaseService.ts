import { PrismaService } from '../prismaService'

export class DatabaseService {
  // Doctor operations
  static async getDoctors(): Promise<IDoctor[]> {
    return await PrismaService.getDoctors() as unknown as IDoctor[]
  }

  static async getDoctorById(id: string): Promise<IDoctor | null> {
    return await PrismaService.getDoctorById(id) as unknown as IDoctor | null
  }

  static async getDoctorByClerkUserId(clerkUserId: string): Promise<IDoctor | null> {
    return await PrismaService.getDoctorByClerkUserId(clerkUserId) as unknown as IDoctor | null
  }

  static async createDoctor(data: any): Promise<IDoctor> {
    return await PrismaService.createDoctor(data) as unknown as IDoctor
  }

  static async updateDoctor(id: string, data: any): Promise<IDoctor> {
    return await PrismaService.updateDoctor(id, data) as unknown as IDoctor
  }

  static async deleteDoctor(id: string): Promise<IDoctor> {
    return await PrismaService.deleteDoctor(id) as unknown as IDoctor
  }

  // Patient operations
  static async getPatients(): Promise<Patient[]> {
    return await PrismaService.getPatients() as unknown as Patient[]
  }

  static async getPatientById(id: string): Promise<Patient | null> {
    return await PrismaService.getPatientById(id) as unknown as Patient | null
  }

  static async getPatientByClerkUserId(clerkUserId: string): Promise<Patient | null> {
    return await PrismaService.getPatientByClerkUserId(clerkUserId) as unknown as Patient | null
  }

  static async getPatientByNameEmailPhone(name: string, email: string, phone: string): Promise<Patient | null> {
    return await PrismaService.getPatientByNameEmailPhone(name, email, phone) as unknown as Patient | null
  }

  static async createPatient(data: any): Promise<Patient> {
    return await PrismaService.createPatient(data) as unknown as Patient
  }

  static async updatePatient(id: string, data: any): Promise<Patient> {
    return await PrismaService.updatePatient(id, data) as unknown as Patient
  }

  static async deletePatient(id: string): Promise<Patient> {
    return await PrismaService.deletePatient(id) as unknown as Patient
  }

  // Appointment operations
  static async getAppointments(filters?: {
    patientId?: string
    doctorId?: string
    status?: string
    date?: Date
  }): Promise<IAppointment[]> {
    return await PrismaService.getAppointments(filters) as unknown as IAppointment[]
  }

  static async getAppointmentById(id: string): Promise<IAppointment | null> {
    return await PrismaService.getAppointmentById(id) as unknown as IAppointment | null
  }

  static async createAppointment(data: any): Promise<IAppointment> {
    return await PrismaService.createAppointment(data) as unknown as IAppointment
  }

  static async updateAppointment(id: string, data: Partial<IAppointment>): Promise<IAppointment> {
    return await PrismaService.updateAppointment(id, data) as unknown as IAppointment
  }

  static async deleteAppointment(id: string): Promise<IAppointment> {
    return await PrismaService.deleteAppointment(id) as unknown as IAppointment
  }

  // Utility methods
  static async getDoctorsBySpecialty(specialty: string): Promise<IDoctor[]> {
    return await PrismaService.getDoctorsBySpecialty(specialty) as unknown as IDoctor[]
  }

  static async getAppointmentsByDateRange(startDate: Date, endDate: Date, doctorId?: string): Promise<IAppointment[]> {
    return await PrismaService.getAppointmentsByDateRange(startDate, endDate, doctorId) as unknown as IAppointment[]
  }
} 