import dbConnect from '../mongodb'
import Doctor from '../models/Doctor'
import Patient from '../models/Patient'
import Appointment from '../models/Appointment'

export class DatabaseService {
  // Doctor operations
  static async getDoctors(): Promise<IDoctor[]> {
    await dbConnect()
    const doctors = await Doctor.find({ isActive: true }).lean()
    return doctors.map(doc => ({
      ...doc,
      id: doc._id?.toString() || '',
      _id: undefined,
      __v: undefined
    })) as unknown as IDoctor[]
  }

  static async getDoctorById(id: string): Promise<IDoctor | null> {
    await dbConnect()
    const doctor = await Doctor.findOne({ _id: id, isActive: true }).lean()
    if (!doctor) return null
    
    return {
      ...doctor,
      id: doctor._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as IDoctor
  }

  static async getDoctorByClerkId(clerkUserId: string): Promise<IDoctor | null> {
    await dbConnect()
    const doctor = await Doctor.findOne({ clerkUserId, isActive: true }).lean()
    if (!doctor) return null
    
    return {
      ...doctor,
      id: doctor._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as IDoctor
  }

  static async getDoctorsBySpecialty(specialty: string): Promise<IDoctor[]> {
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
    })) as unknown as IDoctor[]
  }

  static async createDoctor(doctorData: Omit<IDoctor, 'id' | 'createdAt' | 'updatedAt'>): Promise<IDoctor> {
    await dbConnect()
    const doctor = new Doctor(doctorData)
    const savedDoctor = await doctor.save()
    
    return {
      ...savedDoctor.toObject(),
      id: (savedDoctor._id as { toString(): string })?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as IDoctor
  }

  static async updateDoctor(id: string, updates: Partial<IDoctor>): Promise<IDoctor | null> {
    await dbConnect()
    
    // Handle undefined values by removing them from the database
    const updateData: Record<string, unknown> = { updatedAt: new Date() }
    const unsetData: Record<string, string> = {}
    
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined) {
        unsetData[key] = ""
      } else {
        updateData[key] = value
      }
    }
    
    const updateOperation: Record<string, unknown> = { $set: updateData }
    if (Object.keys(unsetData).length > 0) {
      updateOperation.$unset = unsetData
    }
    
    const doctor = await Doctor.findByIdAndUpdate(
      id,
      updateOperation,
      { new: true , lean: true}
    ).lean()
    
    if (!doctor) return null
    
    return {
      ...doctor,
      id: doctor._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as IDoctor
  }

  static async deleteDoctor(id: string): Promise<boolean> {
    await dbConnect()
    const result = await Doctor.findByIdAndUpdate(id, { isActive: false })
    return !!result
  }

  // Patient operations
  static async getPatientByClerkId(clerkUserId: string): Promise<Patient | null> {
    await dbConnect()
    const patient = await Patient.findOne({ clerkUserId, isActive: true }).lean()
    if (!patient) return null
    
    return {
      ...patient,
      id: patient._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as Patient
  }

  static async getPatientById(id: string): Promise<Patient | null> {
    await dbConnect()
    const patient = await Patient.findOne({ _id: id, isActive: true }).lean()
    if (!patient) return null 
    
    return {
      ...patient,
      id: patient._id?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as Patient
  }

  static async createPatient(patientData: Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>): Promise<Patient> {
    await dbConnect()
    const patient = new Patient(patientData)
    const savedPatient = await patient.save()
    
    return {
      ...savedPatient.toObject(),
      id: (savedPatient._id as { toString(): string })?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as Patient
  }

  static async updatePatient(id: string, updates: Partial<Patient>): Promise<Patient | null> {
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
    } as unknown as Patient
  }

  // Appointment operations
  static async getAppointmentsByPatient(patientId: string): Promise<Appointment[]> {
    await dbConnect()
    const appointments = await Appointment.find({ patientId }).lean()
    
    return appointments.map(apt => ({
      ...apt,
      id: apt._id?.toString() || '',
      _id: undefined,
      __v: undefined
    })) as unknown as Appointment[]
  }

  static async getAppointmentsByDoctor(doctorId: string): Promise<Appointment[]> {
    await dbConnect()
    const appointments = await Appointment.find({ doctorId }).lean()
    
    return appointments.map(apt => ({
      ...apt,
      id: apt._id?.toString() || '',
      _id: undefined,
      __v: undefined
    })) as unknown as Appointment[]
  }

  static async getAppointmentsByDate(date: Date): Promise<Appointment[]> {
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
    })) as unknown as Appointment[]
  }

  static async createAppointment(appointmentData: Omit<Appointment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Appointment> {
    await dbConnect()
    const appointment = new Appointment(appointmentData)
    const savedAppointment = await appointment.save()
    
    return {
      ...savedAppointment.toObject(),
      id: (savedAppointment._id as { toString(): string })?.toString() || '',
      _id: undefined,
      __v: undefined
    } as unknown as Appointment
  }

  static async updateAppointment(id: string, updates: Partial<Appointment>): Promise<Appointment | null> {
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
    } as unknown as Appointment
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