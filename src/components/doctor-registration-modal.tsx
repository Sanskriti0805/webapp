import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { doctorRegistrationSchema, DoctorRegistrationData } from '@/lib/validation/doctor';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

interface DoctorRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: Partial<DoctorRegistrationData>;
}

export default function DoctorRegistrationModal({ isOpen, onClose, onSuccess, initialData }: DoctorRegistrationModalProps) {
  const form = useForm<DoctorRegistrationData>({
    resolver: zodResolver(doctorRegistrationSchema),
    defaultValues: {
      name: initialData?.name || '',
      email: initialData?.email || '',
      phone: initialData?.phone || '',
      specialty: initialData?.specialty || '',
      experience: initialData?.experience || 0,
      rating: initialData?.rating || 0,
      consultationFee: initialData?.consultationFee || 0,
      location: initialData?.location || '',
      bio: initialData?.bio || '',
      education: initialData?.education || [''],
      languages: initialData?.languages || ['English'],
      availability: initialData?.availability || [],
    },
  });
  const [loading, setLoading] = useState(false);

  // Autofill form when initialData changes
  useEffect(() => {
    if (initialData) {
      form.reset({
        name: initialData.name || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        specialty: initialData.specialty || '',
        experience: initialData.experience || 0,
        rating: initialData.rating || 0,
        consultationFee: initialData.consultationFee || 0,
        location: initialData.location || '',
        bio: initialData.bio || '',
        education: initialData.education || [''],
        languages: initialData.languages || ['English'],
        availability: initialData.availability || [],
      });
    }
  }, [initialData, form]);

  const onSubmit = async (values: DoctorRegistrationData) => {
    setLoading(true);
    try {
      const response = await fetch('/api/doctors/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (response.ok) {
        onSuccess();
        onClose();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update doctor profile.');
      }
    } catch {
      alert('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Doctor Profile</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Full Name *</Label>
              <Input id="name" {...form.register('name')} required />
            </div>
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input id="email" type="email" {...form.register('email')} required readOnly />
            </div>
            <div>
              <Label htmlFor="phone">Phone *</Label>
              <Input id="phone" {...form.register('phone')} required readOnly />
            </div>
            <div>
              <Label htmlFor="specialty">Specialty *</Label>
              <Input id="specialty" {...form.register('specialty')} required />
            </div>
            <div>
              <Label htmlFor="experience">Experience (years) *</Label>
              <Input id="experience" type="number" min={0} {...form.register('experience', { valueAsNumber: true })} required />
            </div>
            <div>
              <Label htmlFor="consultationFee">Consultation Fee ($) *</Label>
              <Input id="consultationFee" type="number" min={0} {...form.register('consultationFee', { valueAsNumber: true })} required />
            </div>
            <div>
              <Label htmlFor="location">Location *</Label>
              <Input id="location" {...form.register('location')} required />
            </div>
            <div>
              <Label htmlFor="languages">Languages</Label>
              <Input id="languages" {...form.register('languages.0')} placeholder="English" />
            </div>
          </div>
          <div>
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" {...form.register('bio')} rows={3} />
          </div>
          <div>
            <Label>Education</Label>
            <Input {...form.register('education.0')} placeholder="Medical Degree" />
          </div>
          {/* TODO: Add UI for editing availability array */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 