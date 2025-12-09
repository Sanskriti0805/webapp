"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CheckCircle,
  User,
  MapPin,
  Loader2,
  Phone,
  LogOut,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { toast } from "sonner";

// Email and phone validation helpers
const validateEmail = (email: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const validatePhone = (phone: string) => {
  return /^\+?\d{10,15}$/.test(phone.replace(/\s|-/g, ""));
};

type PageStep = 'checking' | 'detailed-form' | 'submitted';

export default function BookAppointment() {
  const router = useRouter();
  
  const [step, setStep] = useState<PageStep>('checking');
  const [loading, setLoading] = useState(false);
  const [submissionData, setSubmissionData] = useState<any>(null);
  const [patientData, setPatientData] = useState<any>(null);

  // Detailed form data
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    street: "",
    city: "",
    state: "",
    zipCode: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactRelationship: "",
  });

  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    phone?: string;
  }>({});

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/patient/session', {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success("Logged out successfully");
        router.push('/');
      } else {
        toast.error("Failed to logout");
      }
    } catch (error) {
      console.error("Error logging out:", error);
      toast.error("An error occurred while logging out");
    }
  };

  // Check if patient is signed in
  useEffect(() => {
    const checkPatientSession = async () => {
      try {
        const response = await fetch('/api/patient/session');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.patient) {
            // Patient is logged in - show detailed form
            setPatientData(data.patient);
            setFormData({
              name: data.patient.name || "",
              email: data.patient.email || "",
              phone: data.patient.phone || "",
              dateOfBirth: data.patient.dateOfBirth ? new Date(data.patient.dateOfBirth).toISOString().split('T')[0] : "",
              gender: data.patient.gender || "",
              street: data.patient.street || "",
              city: data.patient.city || "",
              state: data.patient.state || "",
              zipCode: data.patient.zipCode || "",
              emergencyContactName: data.patient.emergencyContactName || "",
              emergencyContactPhone: data.patient.emergencyContactPhone || "",
              emergencyContactRelationship: data.patient.emergencyContactRelationship || "",
            });
            setStep('detailed-form');
          } else {
            // Not logged in - redirect to sign up
            router.push('/patient/sign-up?redirect_url=/book');
          }
        } else {
          // Not logged in - redirect to sign up
          router.push('/patient/sign-up?redirect_url=/book');
        }
      } catch (error) {
        console.log('No active patient session, redirecting to sign up');
        router.push('/patient/sign-up?redirect_url=/book');
      }
    };

    checkPatientSession();
  }, [router]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'email' || field === 'phone') {
      setFieldErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    const errors: { email?: string; phone?: string } = {};
    
    if (!formData.name || !formData.email || !formData.phone || !formData.dateOfBirth || !formData.gender) {
      toast.error("Please fill in all required fields (marked with *)");
      return;
    }

    if (!validateEmail(formData.email)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!validatePhone(formData.phone)) {
      errors.phone = "Please enter a valid phone number (10-15 digits, numbers only).";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.error("Please correct the highlighted errors.");
      return;
    }

    setLoading(true);
    
    try {
      const response = await fetch("/api/patient-forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(data.message || "Form submitted successfully! Our staff will contact you soon.");
        setStep('submitted');
        setSubmissionData(data.data);
      } else {
        toast.error(data.error || "Failed to submit form");
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error("Failed to submit form. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Show loading state while checking authentication
  if (step === 'checking') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 flex items-center justify-center">
        <Card className="shadow-xl max-w-md">
          <CardContent className="pt-6 text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show success message
  if (step === 'submitted' && submissionData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 p-6">
        <div className="max-w-4xl mx-auto pt-20">
          <Card className="shadow-xl">
            <CardHeader className="text-center space-y-4">
              <div className="flex justify-center">
                <CheckCircle className="h-16 w-16 text-green-500" />
              </div>
              <CardTitle className="text-3xl">Form Submitted Successfully!</CardTitle>
              <CardDescription className="text-lg">
                Your information has been updated. Our staff will review your form and contact you soon.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-blue-50 p-6 rounded-lg space-y-3">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Submission Details
                </h3>
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium">Status:</span> <span className="capitalize text-blue-600">{submissionData.status}</span></p>
                  <p><span className="font-medium">Submitted:</span> {new Date(submissionData.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="text-center text-sm text-gray-600">
                <p>We typically respond within 24-48 hours. You will receive an email or phone call from our staff.</p>
              </div>

              <div className="text-center">
                <Button
                  variant="outline"
                  onClick={() => {
                    setStep('detailed-form');
                    setSubmissionData(null);
                  }}
                >
                  Submit Another Form
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show detailed form (authenticated users only)
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header with Logo */}
        <div className="text-center mb-8">
          <Logo size="lg" className="mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Book Your Appointment
          </h1>
          <p className="text-gray-600">
            {patientData 
              ? "Your basic information is locked. You can update optional fields below."
              : "Please fill in your details. Our staff will contact you to schedule your appointment."
            }
          </p>
          {patientData && (
            <div className="mt-3 flex items-center justify-center gap-3">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                <User className="h-4 w-4" />
                Logged in as {patientData.name || patientData.email}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="border-red-300 text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          )}
        </div>

        <Card className="shadow-xl">
          <CardHeader className="space-y-2">
            <div className="flex items-center gap-3">
              <User className="h-8 w-8 text-blue-600" />
              <div>
                <CardTitle className="text-2xl">Your Information</CardTitle>
                <CardDescription>Fields marked with * are required</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-xl font-semibold border-b pb-2 flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Personal Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      disabled={!!patientData}
                      className={patientData ? "bg-gray-100 cursor-not-allowed" : ""}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      className={`${fieldErrors.email ? "border-red-500" : ""} ${patientData ? "bg-gray-100 cursor-not-allowed" : ""}`}
                      disabled={!!patientData}
                      required
                    />
                    {fieldErrors.email && (
                      <p className="text-red-500 text-xs mt-1">{fieldErrors.email}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      className={`${fieldErrors.phone ? "border-red-500" : ""} ${patientData ? "bg-gray-100 cursor-not-allowed" : ""}`}
                      disabled={!!patientData}
                      required
                    />
                    {fieldErrors.phone && (
                      <p className="text-red-500 text-xs mt-1">{fieldErrors.phone}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                      disabled={!!patientData}
                      className={patientData ? "bg-gray-100 cursor-not-allowed" : ""}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="gender">Gender *</Label>
                    <Select value={formData.gender} onValueChange={(value) => handleInputChange("gender", value)} disabled={!!patientData} required>
                      <SelectTrigger className={patientData ? "bg-gray-100 cursor-not-allowed" : ""}>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="space-y-4">
                <h3 className="text-xl font-semibold border-b pb-2 flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Address (Optional)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="street">Street Address</Label>
                    <Input
                      id="street"
                      value={formData.street}
                      onChange={(e) => handleInputChange("street", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => handleInputChange("city", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => handleInputChange("state", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="zipCode">Zip Code</Label>
                    <Input
                      id="zipCode"
                      value={formData.zipCode}
                      onChange={(e) => handleInputChange("zipCode", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="space-y-4">
                <h3 className="text-xl font-semibold border-b pb-2 flex items-center gap-2">
                  <Phone className="h-5 w-5" />
                  Emergency Contact (Optional)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="emergencyContactName">Name</Label>
                    <Input
                      id="emergencyContactName"
                      value={formData.emergencyContactName}
                      onChange={(e) => handleInputChange("emergencyContactName", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="emergencyContactPhone">Phone</Label>
                    <Input
                      id="emergencyContactPhone"
                      type="tel"
                      value={formData.emergencyContactPhone}
                      onChange={(e) => handleInputChange("emergencyContactPhone", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="emergencyContactRelationship">Relationship</Label>
                    <Input
                      id="emergencyContactRelationship"
                      value={formData.emergencyContactRelationship}
                      onChange={(e) => handleInputChange("emergencyContactRelationship", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-4 pt-6 border-t">
                <Button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 px-8" size="lg">
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Form"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
