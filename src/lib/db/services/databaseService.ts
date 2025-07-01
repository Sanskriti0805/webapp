import dbConnect from '../mongodb'
import Doctor from '../models/Doctor'
import Patient from '../models/Patient'
import Appointment from '../models/Appointment'
import { Doctor as DoctorType, Patient as PatientType, Appointment as AppointmentType } from '../schema'

export class DatabaseService {
  // Doctor operations
  static async getDoctors(): Promise<DoctorType[]> {
    await dbConnect()
    const doctors = await Doctor.find({ isActive: true }).lean()
    return doctors.map(doc => ({
      ...doc,
      id: doc._id?.toString() || '',
      _id: undefined,
      __v: undefined
    })) as unknown as DoctorType[]
  }

  static async getDoctorById(id: string): Promise<DoctorType | null> {
    await dbConnect()
    const doctor = await Doctor.findOne({ _id: id, isActive: true }).lean()
    if (!doctor) return null
    
    return {
      ...doctor,
      id: doctor._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as DoctorType
  }

  static async getDoctorByClerkId(clerkUserId: string): Promise<DoctorType | null> {
    await dbConnect()
    const doctor = await Doctor.findOne({ clerkUserId, isActive: true }).lean()
    if (!doctor) return null
    
    return {
      ...doctor,
      id: doctor._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as DoctorType
  }

  static async getDoctorsBySpecialty(specialty: string): Promise<DoctorType[]> {
    await dbConnect()
    const doctors = await Doctor.find({
      isActive: true,
      specialty: { $regex: specialty, $options: 'i' }
    }).lean()
    
    return doctors.map(doc => ({
      ...doc,
      id: doc._id?.toString() || '',
      _id: undefined,
      __v: undefined
    })) as unknown as DoctorType[]
  }

  static async createDoctor(doctorData: Omit<DoctorType, 'id' | 'createdAt' | 'updatedAt'>): Promise<DoctorType> {
    await dbConnect()
    const doctor = new Doctor(doctorData)
    const savedDoctor = await doctor.save()
    
    return {
      ...savedDoctor.toObject(),
      id: (savedDoctor._id as { toString(): string })?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as DoctorType
  }

  static async updateDoctor(id: string, updates: Partial<DoctorType>): Promise<DoctorType | null> {
    await dbConnect()
    const doctor = await Doctor.findByIdAndUpdate(
      id,
      { ...updates, updatedAt: new Date() },
      { new: true }
    ).lean()
    
    if (!doctor) return null
    
    return {
      ...doctor,
      id: doctor._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as DoctorType
  }

  static async deleteDoctor(id: string): Promise<boolean> {
    await dbConnect()
    const result = await Doctor.findByIdAndUpdate(id, { isActive: false })
    return !!result
  }

  // Patient operations
  static async getPatientByClerkId(clerkUserId: string): Promise<PatientType | null> {
    await dbConnect()
    const patient = await Patient.findOne({ clerkUserId, isActive: true }).lean()
    if (!patient) return null
    
    return {
      ...patient,
      id: patient._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as PatientType
  }

  static async getPatientById(id: string): Promise<PatientType | null> {
    await dbConnect()
    const patient = await Patient.findOne({ _id: id, isActive: true }).lean()
    if (!patient) return null
    
    return {
      ...patient,
      id: patient._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as PatientType
  }

  static async createPatient(patientData: Omit<PatientType, 'id' | 'createdAt' | 'updatedAt'>): Promise<PatientType> {
    await dbConnect()
    const patient = new Patient(patientData)
    const savedPatient = await patient.save()
    
    return {
      ...savedPatient.toObject(),
      id: (savedPatient._id as { toString(): string })?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as PatientType
  }

  static async updatePatient(id: string, updates: Partial<PatientType>): Promise<PatientType | null> {
    await dbConnect()
    const patient = await Patient.findByIdAndUpdate(
      id,
      { ...updates, updatedAt: new Date() },
      { new: true }
    ).lean()
    
    if (!patient) return null
    
    return {
      ...patient,
      id: patient._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as PatientType
  }

  // Appointment operations
  static async getAppointmentsByPatient(patientId: string): Promise<AppointmentType[]> {
    await dbConnect()
    const appointments = await Appointment.find({ patientId }).lean()
    
    return appointments.map(apt => ({
      ...apt,
      id: apt._id?.toString() || '',
      _id: undefined,
      __v: undefined
    })) as unknown as AppointmentType[]
  }

  static async getAppointmentsByDoctor(doctorId: string): Promise<AppointmentType[]> {
    await dbConnect()
    const appointments = await Appointment.find({ doctorId }).lean()
    
    return appointments.map(apt => ({
      ...apt,
      id: apt._id?.toString() || '',
      _id: undefined,
      __v: undefined
    })) as unknown as AppointmentType[]
  }

  static async getAppointmentsByDate(date: Date): Promise<AppointmentType[]> {
    await dbConnect()
    const startOfDay = new Date(date)
    startOfDay.setHours(0, 0, 0, 0)
    
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)
    
    const appointments = await Appointment.find({
      date: { $gte: startOfDay, $lte: endOfDay }
    }).lean()
    
    return appointments.map(apt => ({
      ...apt,
      id: apt._id?.toString() || '',
      _id: undefined,
      __v: undefined
    })) as unknown as AppointmentType[]
  }

  static async createAppointment(appointmentData: Omit<AppointmentType, 'id' | 'createdAt' | 'updatedAt'>): Promise<AppointmentType> {
    await dbConnect()
    const appointment = new Appointment(appointmentData)
    const savedAppointment = await appointment.save()
    
    return {
      ...savedAppointment.toObject(),
      id: (savedAppointment._id as { toString(): string })?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as AppointmentType
  }

  static async updateAppointment(id: string, updates: Partial<AppointmentType>): Promise<AppointmentType | null> {
    await dbConnect()
    const appointment = await Appointment.findByIdAndUpdate(
      id,
      { ...updates, updatedAt: new Date() },
      { new: true }
    ).lean()
    
    if (!appointment) return null
    
    return {
      ...appointment,
      id: appointment._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as AppointmentType
  }

  static async deleteAppointment(id: string): Promise<boolean> {
    await dbConnect()
    const result = await Appointment.findByIdAndDelete(id)
    return !!result
  }

  // Check for appointment conflicts
  static async checkAppointmentConflict(
    doctorId: string,
    date: Date,
    startTime: string,
    endTime: string,
    excludeAppointmentId?: string
  ): Promise<boolean> {
    await dbConnect()
    
    const startOfDay = new Date(date)
    startOfDay.setHours(0, 0, 0, 0)
    
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)
    
    const query: Record<string, unknown> = {
      doctorId,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $nin: ['cancelled', 'no-show'] },
      $or: [
        {
          startTime: { $lt: endTime },
          endTime: { $gt: startTime }
        }
      ]
    }
    
    if (excludeAppointmentId) {
      query._id = { $ne: excludeAppointmentId }
    }
    
    const conflictingAppointment = await Appointment.findOne(query)
    return !!conflictingAppointment
  }
} 