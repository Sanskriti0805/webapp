"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Clock,
  User,
  Mail,
  Phone,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Star,
  MapPin,
  DollarSign,
} from "lucide-react";
// Global types are now available without imports
import { Logo } from "@/components/ui/logo";

// Email and phone validation helpers
const validateEmail = (email: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const validatePhone = (phone: string) => {
  // Accepts 10-15 digits, optional +, no letters
  return /^\+?\d{10,15}$/.test(phone.replace(/\s|-/g, ""));
};

export default function BookAppointment() {
  const [currentStep, setCurrentStep] = useState(1);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [availability, setAvailability] = useState<DaySchedule[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guest information
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [consultationType, setConsultationType] = useState<
    "physical" | "video"
  >("physical");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    phone?: string;
  }>({});

  const [bookedAppointments, setBookedAppointments] = useState<Appointment[]>(
    []
  );

  // Fetch doctors on component mount
  useEffect(() => {
    fetchDoctors();
  }, []);

  // Fetch booked appointments for selected doctor and date
  useEffect(() => {
    const fetchBookedAppointments = async () => {
      if (selectedDoctor && selectedDate) {
        try {
          const response = await fetch(
            `/api/appointments?doctorId=${selectedDoctor.id}&date=${selectedDate}`
          );
          const data = await response.json();
          if (data.success) {
            setBookedAppointments(data.data);
          } else {
            setBookedAppointments([]);
          }
        } catch {
          setBookedAppointments([]);
        }
      } else {
        setBookedAppointments([]);
      }
    };
    fetchBookedAppointments();
  }, [selectedDoctor, selectedDate]);

  // Helper to check if a slot is booked
  const isSlotBooked = (date: string, time: string) => {
    return bookedAppointments.some((apt: Appointment) => {
      if (apt.date && apt.startTime && apt.endTime) {
        // Format appointment date consistently to avoid timezone issues
        const aptDate = new Date(apt.date);
        const aptYear = aptDate.getFullYear();
        const aptMonth = (aptDate.getMonth() + 1).toString().padStart(2, "0");
        const aptDay = aptDate.getDate().toString().padStart(2, "0");
        const aptDateStr = `${aptYear}-${aptMonth}-${aptDay}`;

        if (aptDateStr !== date) return false;
        // Compare times as strings (HH:mm)
        return time >= apt.startTime && time < apt.endTime;
      }
      return false;
    });
  };

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/doctors");
      const data = await response.json();

      if (data.success) {
        setDoctors(data.data);
      } else {
        setError("Failed to load doctors");
      }
    } catch {
      setError("Failed to load doctors");
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctorAvailability = async (doctorId: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/doctors/${doctorId}/availability`);
      const data = await response.json();

      if (data.success) {
        setAvailability(data.data.availability);
      } else {
        setError("Failed to load availability");
      }
    } catch {
      setError("Failed to load availability");
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorSelect = async (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setSelectedDate("");
    setSelectedTime("");
    setCurrentStep(2);
    await fetchDoctorAvailability(doctor.id);
  };

  const handleTimeSlotSelect = async (date: string, time: string) => {
    // Refresh availability to ensure slot is still available
    if (selectedDoctor) {
      setLoading(true);
      await fetchDoctorAvailability(selectedDoctor.id);
      setLoading(false);

      // Find the specific slot to check if it's still available
      const dayAvailability = availability.find(
        (day: DaySchedule) => day.date === date
      );
      const slot = dayAvailability?.slots.find(
        (s: TimeSlot) => s.time === time
      );

      if (!slot?.isAvailable) {
        setError(
          "This time slot is no longer available. Please select another time."
        );
        return;
      }
    }

    setSelectedDate(date);
    setSelectedTime(time);
    setCurrentStep(3);
    setError(null);
  };

  const handleDetailsSubmit = () => {
    const errors: { email?: string; phone?: string } = {};
    if (!guestName || !guestEmail || !guestPhone) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!validateEmail(guestEmail)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!validatePhone(guestPhone)) {
      errors.phone =
        "Please enter a valid phone number (10-15 digits, numbers only).";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError("Please correct the highlighted errors.");
      return;
    }
    setCurrentStep(4);
    setError(null);
  };

  const handlePayment = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTime) return;

    const errors: { email?: string; phone?: string } = {};
    if (!guestName || !guestEmail || !guestPhone) {
      setError("Please fill in all guest information fields.");
      return;
    }
    if (!validateEmail(guestEmail)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!validatePhone(guestPhone)) {
      errors.phone =
        "Please enter a valid phone number (10-15 digits, numbers only).";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError("Please correct the highlighted errors.");
      return;
    }

    setLoading(true);
    try {
      // Refresh availability one more time before payment
      await fetchDoctorAvailability(selectedDoctor.id);
      const dayAvailability = availability.find(
        (day: DaySchedule) => day.date === selectedDate
      );
      const slot = dayAvailability?.slots.find(
        (s: TimeSlot) => s.time === selectedTime
      );
      if (!slot?.isAvailable || isSlotBooked(selectedDate, selectedTime)) {
        setError(
          "This time slot is no longer available. Please select another time."
        );
        setCurrentStep(2);
        setLoading(false);
        return;
      }

      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: selectedDoctor.consultationFee * 100,
          doctorId: selectedDoctor.id,
          doctorName: selectedDoctor.name,
          date: selectedDate,
          time: selectedTime,
          patientEmail: guestEmail,
          guestName,
          guestEmail,
          guestPhone,
          consultationType,
          isGuest: true,
          reason: "General consultation",
        }),
      });
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL received");
      }
    } catch (error) {
      console.error("Payment error:", error);
      setError(error instanceof Error ? error.message : "Payment failed");
    } finally {
      setLoading(false);
    }
  };

  const calculateEndTime = (startTime: string) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const endMinutes = minutes + 30;
    const endHours = hours + Math.floor(endMinutes / 60);
    const finalMinutes = endMinutes % 60;
    return `${endHours.toString().padStart(2, "0")}:${finalMinutes
      .toString()
      .padStart(2, "0")}`;
  };

  const renderDoctorSelection = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Select a Doctor</h2>
        <p className="text-gray-600">
          Choose from our qualified healthcare professionals
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading doctors...</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doctor) => (
            <Card
              key={doctor.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => handleDoctorSelect(doctor)}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{doctor.name}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-yellow-400 fill-current" />
                    <span className="text-sm">{doctor.rating}</span>
                  </div>
                </div>
                <CardDescription className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {doctor.location}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <Badge variant="secondary">{doctor.specialty}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                      {doctor.experience} years experience
                    </span>
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <span className="font-semibold">
                        ${doctor.consultationFee}
                      </span>
                    </div>
                  </div>
                  <Button className="w-full" variant="outline">
                    Select Doctor
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderTimeSelection = () => (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm" onClick={() => setCurrentStep(1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Doctors
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Select Time</h2>
          <p className="text-gray-600">
            Choose your preferred appointment time
          </p>
        </div>
      </div>

      {selectedDoctor && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              {selectedDoctor.name}
            </CardTitle>
            <CardDescription>
              {selectedDoctor.specialty} • {selectedDoctor.location}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading availability...</div>
        </div>
      ) : availability.length === 0 ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">No availability found</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {availability.map((day) => (
            <Card key={day.date} className="overflow-hidden">
              <CardHeader className="bg-gray-50">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  {new Date(day.date).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="space-y-2">
                  {day.slots.map((slot: TimeSlot) => (
                    <Button
                      key={slot.time}
                      variant={
                        slot.isAvailable && !isSlotBooked(day.date, slot.time)
                          ? "default"
                          : "outline"
                      }
                      disabled={
                        !slot.isAvailable || isSlotBooked(day.date, slot.time)
                      }
                      className="w-full justify-start"
                      onClick={() => handleTimeSlotSelect(day.date, slot.time)}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      {slot.time}
                      {!slot.isAvailable && (
                        <span className="ml-2 text-xs">(Unavailable)</span>
                      )}
                      {isSlotBooked(day.date, slot.time) && (
                        <span className="ml-2 text-xs">(Booked)</span>
                      )}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderDetailsForm = () => (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm" onClick={() => setCurrentStep(2)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Time Selection
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Your Information</h2>
          <p className="text-gray-600">
            Please provide your details for the appointment
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name *</Label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Enter your full name"
                className="pl-10"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email Address *</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="email"
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="Enter your email address"
                className={`pl-10 ${fieldErrors.email ? "border-red-500" : ""}`}
                required
              />
            </div>
            {fieldErrors.email && (
              <p className="text-red-500 text-xs mt-1">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="phone"
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="Enter your phone number"
                className={`pl-10 ${fieldErrors.phone ? "border-red-500" : ""}`}
                required
              />
            </div>
            {fieldErrors.phone && (
              <p className="text-red-500 text-xs mt-1">{fieldErrors.phone}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Consultation Type *</Label>
            <div className="grid grid-cols-2 gap-3">
              <div
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  consultationType === "physical"
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => setConsultationType("physical")}
              >
                <div className="flex items-center space-x-2">
                  <MapPin className="h-5 w-5 text-blue-600" />
                  <div>
                    <div className="font-medium text-gray-900">Physical</div>
                    <div className="text-sm text-gray-500">In-person visit</div>
                  </div>
                </div>
              </div>
              <div
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  consultationType === "video"
                    ? "border-purple-500 bg-purple-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => setConsultationType("video")}
              >
                <div className="flex items-center space-x-2">
                  <div className="h-5 w-5 text-purple-600">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Video</div>
                    <div className="text-sm text-gray-500">
                      Remote consultation
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Button
            className="w-full bg-blue-600 hover:bg-blue-700"
            size="lg"
            onClick={handleDetailsSubmit}
          >
            Continue to Payment
            <ArrowLeft className="ml-2 h-4 w-4 rotate-180" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  const renderPaymentConfirmation = () => (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm" onClick={() => setCurrentStep(3)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Details
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Payment Confirmation
          </h2>
          <p className="text-gray-600">
            Review your appointment details and proceed to payment
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Appointment Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-semibold">{selectedDoctor?.name}</p>
                <p className="text-sm text-gray-600">
                  {selectedDoctor?.specialty}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-semibold">
                  {new Date(selectedDate).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                <p className="text-sm text-gray-600">
                  {selectedTime} - {calculateEndTime(selectedTime)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-purple-600" />
              <div>
                <p className="font-semibold">{guestName}</p>
                <p className="text-sm text-gray-600">{guestEmail}</p>
                <p className="text-sm text-gray-600">{guestPhone}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span>Consultation Fee</span>
              <span className="font-semibold">
                ${selectedDoctor?.consultationFee}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span>Tax</span>
              <span>$0.00</span>
            </div>
            <div className="border-t pt-4">
              <div className="flex justify-between items-center text-lg font-bold">
                <span>Total</span>
                <span>${selectedDoctor?.consultationFee}</span>
              </div>
            </div>
            <Button
              className="w-full bg-green-600 hover:bg-green-700"
              size="lg"
              onClick={handlePayment}
              disabled={loading}
            >
              {loading ? "Processing..." : "Proceed to Payment"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header with Logo */}
        <div className="text-center mb-8">
          <Logo size="lg" className="mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Book Your Appointment
          </h1>
          <p className="text-gray-600">
            Schedule your consultation with our expert healthcare professionals
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    currentStep >= step
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {currentStep > step ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    step
                  )}
                </div>
                {step < 4 && (
                  <div
                    className={`w-16 h-1 mx-2 ${
                      currentStep > step ? "bg-blue-600" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-center mt-4 space-x-8 text-sm">
            <span
              className={
                currentStep >= 1 ? "text-blue-600 font-medium" : "text-gray-500"
              }
            >
              Select Doctor
            </span>
            <span
              className={
                currentStep >= 2 ? "text-blue-600 font-medium" : "text-gray-500"
              }
            >
              Choose Time
            </span>
            <span
              className={
                currentStep >= 3 ? "text-blue-600 font-medium" : "text-gray-500"
              }
            >
              Your Details
            </span>
            <span
              className={
                currentStep >= 4 ? "text-blue-600 font-medium" : "text-gray-500"
              }
            >
              Payment
            </span>
          </div>
        </div>

        {/* Step Content */}
        {currentStep === 1 && renderDoctorSelection()}
        {currentStep === 2 && renderTimeSelection()}
        {currentStep === 3 && renderDetailsForm()}
        {currentStep === 4 && renderPaymentConfirmation()}
      </div>
    </div>
  );
}
