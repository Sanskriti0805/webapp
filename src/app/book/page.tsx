"use client";

import { useState, useEffect } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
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
  Mail,
  Phone,
  MapPin,
  Loader2,
  Lock,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { toast } from "sonner";
import BasicProfileForm from "@/components/BasicProfileForm";

// Email and phone validation helpers
const validateEmail = (email: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const validatePhone = (phone: string) => {
  // Accepts 10-15 digits, optional +, no letters
  return /^\+?\d{10,15}$/.test(phone.replace(/\s|-/g, ""));
};

type PageStep = 'loading' | 'auth-required' | 'basic-profile' | 'detailed-form' | 'submitted';

export default function BookAppointment() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();
  
  const [step, setStep] = useState<PageStep>('loading');
  const [loading, setLoading] = useState(false);
  const [submissionData, setSubmissionData] = useState<any>(null);
  const [patientData, setPatientData] = useState<any>(null);

  // Form data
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

  // Check authentication and profile status
  useEffect(() => {
    const checkProfileStatus = async () => {
      if (!isLoaded) return;

      // ENFORCE AUTHENTICATION - No guest users allowed
      if (!isSignedIn) {
        console.log('[BOOK] User not authenticated - showing sign in required');
        setStep('auth-required');
        return;
      }

      // Authenticated users - check if profile exists
      try {
        console.log('[BOOK] Checking patient profile for authenticated user');
        const response = await fetch('/api/patient/profile-check');
        const data = await response.json();

        if (data.success && data.exists) {
          // Profile exists - autofill form with patient data
          console.log('[BOOK] Patient profile found - autofilling form');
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
        } else if (data.success && !data.exists) {
          // No profile - show basic profile form first
          console.log('[BOOK] No patient profile - showing basic profile form');
          setPatientData(data.clerkData);
          setStep('basic-profile');
        } else {
          toast.error(data.error || 'Failed to check profile');
          setStep('detailed-form'); // Fallback to form
        }
      } catch (error) {
        console.error('[BOOK] Error checking profile:', error);
        toast.error('Failed to load your profile. You can still submit the form.');
        setStep('detailed-form'); // Fallback to form
      }
    };

    checkProfileStatus();
  }, [isSignedIn, isLoaded]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear field-specific errors when user types
    if (field === 'email' || field === 'phone') {
      setFieldErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleBasicProfileComplete = (profileData: any) => {
    console.log('[BOOK] Basic profile created, showing detailed form');
    setPatientData(profileData);
    // Autofill with basic profile data
    setFormData(prev => ({
      ...prev,
      name: profileData.name || prev.name,
      email: profileData.email || prev.email,
      phone: profileData.phone || prev.phone,
      dateOfBirth: profileData.dateOfBirth ? new Date(profileData.dateOfBirth).toISOString().split('T')[0] : prev.dateOfBirth,
      gender: profileData.gender || prev.gender,
    }));
    setStep('detailed-form');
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
        // Handle case where profile is required
        if (data.requiresProfileCreation) {
          toast.error("Please complete your profile first");
          setStep('basic-profile');
        } else {
          toast.error(data.error || "Failed to submit form");
        }
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error("Failed to submit form. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Show loading state
  if (step === 'loading') {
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

  // Show authentication required screen
  if (step === 'auth-required') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 flex items-center justify-center p-4">
        <Card className="shadow-xl max-w-md w-full">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="bg-blue-100 p-4 rounded-full">
                <Lock className="h-12 w-12 text-blue-600" />
              </div>
            </div>
            <CardTitle className="text-2xl">Authentication Required</CardTitle>
            <CardDescription className="text-base">
              Please sign in to submit a patient form. This helps us keep your medical information secure and linked to your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg space-y-2 text-sm">
              <p className="font-medium text-blue-900">Benefits of signing in:</p>
              <ul className="list-disc list-inside space-y-1 text-blue-700">
                <li>Autofill your information on future visits</li>
                <li>Track your medical history</li>
                <li>Secure access to your data</li>
                <li>Easy appointment management</li>
              </ul>
            </div>
            
            <div className="flex flex-col gap-3 pt-2">
              <SignInButton mode="modal" forceRedirectUrl="/book">
                <Button className="w-full bg-blue-600 hover:bg-blue-700" size="lg">
                  Sign In
                </Button>
              </SignInButton>
              
              <SignInButton mode="modal" forceRedirectUrl="/book">
                <Button variant="outline" className="w-full" size="lg">
                  Create Account
                </Button>
              </SignInButton>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show basic profile form for new patients
  if (step === 'basic-profile') {
    return <BasicProfileForm clerkData={patientData} onComplete={handleBasicProfileComplete} />;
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
                    // Keep patient data for autofill (user is always authenticated)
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

  // Show detailed form (Step 2 or guest form)
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header with Logo */}
        <div className="text-center mb-8">
          <Logo size="lg" className="mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Update Your Information
          </h1>
          <p className="text-gray-600">
            {patientData 
              ? "Review and update your details below. Any changes will be saved to your profile."
              : "Please fill in your details. Our staff will contact you to schedule your appointment."
            }
          </p>
          {patientData && (
            <div className="mt-3">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                <User className="h-4 w-4" />
                Logged in as {patientData.name || patientData.email}
              </span>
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
                      className={fieldErrors.email ? "border-red-500" : ""}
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
                      className={fieldErrors.phone ? "border-red-500" : ""}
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
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="gender">Gender *</Label>
                    <Select value={formData.gender} onValueChange={(value) => handleInputChange("gender", value)} required>
                      <SelectTrigger>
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
