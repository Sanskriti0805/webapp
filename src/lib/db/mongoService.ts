import dbConnect from './mongodb'
import Doctor from './models/Doctor'
import Patient from './models/Patient'
import Appointment from './models/Appointment'

export class MongoService {
  // Doctor operations
  static async getDoctors() {
    await dbConnect()
    const doctors = await Doctor.find({ isActive: true }).lean()
    return doctors.map(doc => ({
      ...doc,
      id: doc._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }))
  }

  static async getDoctorById(id: string) {
    await dbConnect()
    const doctor = await Doctor.findOne({ _id: id, isActive: true }).lean()
    if (!doctor) return null
    
    return {
      ...doctor,
      id: doctor._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }
  }

  static async getDoctorsBySpecialty(specialty: string) {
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
    }))
  }

  static async createDoctor(doctorData: any) {
    await dbConnect()
    const doctor = new Doctor(doctorData)
    const savedDoctor = await doctor.save()
    
    return {
      ...savedDoctor.toObject(),
      id: savedDoctor._id.toString(),
      _id: undefined,
      __v: undefined
    }
  }

  static async updateDoctor(id: string, updates: any) {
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
    }
  }

  static async deleteDoctor(id: string) {
    await dbConnect()
    const result = await Doctor.findByIdAndUpdate(id, { isActive: false })
    return !!result
  }

  // Patient operations
  static async getPatientByClerkId(clerkUserId: string) {
    await dbConnect()
    const patient = await Patient.findOne({ clerkUserId, isActive: true }).lean()
    if (!patient) return null
    
    return {
      ...patient,
      id: patient._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }
  }

  static async createPatient(patientData: any) {
    await dbConnect()
    const patient = new Patient(patientData)
    const savedPatient = await patient.save()
    
    return {
      ...savedPatient.toObject(),
      id: savedPatient._id.toString(),
      _id: undefined,
      __v: undefined
    }
  }

  static async updatePatient(id: string, updates: any) {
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
    }
  }

  // Appointment operations
  static async getAppointmentsByPatient(patientId: string) {
    await dbConnect()
    const appointments = await Appointment.find({ patientId }).lean()
    
    return appointments.map(apt => ({
      ...apt,
      id: apt._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }))
  }

  static async getAppointmentsByDoctor(doctorId: string) {
    await dbConnect()
    const appointments = await Appointment.find({ doctorId }).lean()
    
    return appointments.map(apt => ({
      ...apt,
      id: apt._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }))
  }

  static async getAppointmentsByDate(date: Date) {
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
    }))
  }

  static async getAllAppointments() {
    await dbConnect()
    const appointments = await Appointment.find({}).lean()
    
    return appointments.map(apt => ({
      ...apt,
      id: apt._id?.toString() || '',
      _id: undefined,
      __v: undefined
    }))
  }

  static async createAppointment(appointmentData: any) {
    await dbConnect()
    const appointment = new Appointment(appointmentData)
    const savedAppointment = await appointment.save()
    
    return {
      ...savedAppointment.toObject(),
      id: savedAppointment._id.toString(),
      _id: undefined,
      __v: undefined
    }
  }

  static async updateAppointment(id: string, updates: any) {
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
    }
  }

  static async deleteAppointment(id: string) {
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
  ) {
    await dbConnect()
    
    const startOfDay = new Date(date)
    startOfDay.setHours(0, 0, 0, 0)
    
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)
    
    const query: any = {
      doctorId,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $nin: ['cancelled', 'no-show'] },
      $or: [
        // Check for overlapping time slots
        {
          startTime: { $lt: endTime },
          endTime: { $gt: startTime }
        }
      ]
    }
    
    if (excludeAppointmentId) {
      query._id = { $ne: excludeAppointmentId }
    }
    
    const conflictingAppointments = await Appointment.find(query).lean()
    console.log('conflictingAppointments', doctorId,  conflictingAppointments)
    
    if (conflictingAppointments.length > 0) {
      console.log(`Found ${conflictingAppointments.length} conflicting appointments:`, 
        conflictingAppointments.map(apt => ({
          id: apt._id,
          startTime: apt.startTime,
          endTime: apt.endTime,
          status: apt.status
        }))
      )
      return true
    }
    
    return false
  }
} 