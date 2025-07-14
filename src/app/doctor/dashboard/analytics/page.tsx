"use client";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { User, Mail, Contact, CalendarIcon } from "lucide-react";
import { format } from "date-fns";

const AnalyticsPage: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState<Date>();
  const [showCalendar, setShowCalendar] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);

  // Handle click outside to close calendar
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        calendarRef.current &&
        !calendarRef.current.contains(event.target as Node)
      ) {
        setShowCalendar(false);
      }
    };

    if (showCalendar) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showCalendar]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Analytics</h1>

        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button className="cursor-pointer">Add Patient</Button>
          </SheetTrigger>
          <SheetContent
            side="right"
            className={cn(
              "m-2 rounded-lg h-[calc(100vh-1rem)]",
              "!w-[calc(100vw-2rem)] sm:!w-[600px] md:!w-[700px] lg:!w-[800px] xl:!w-[900px] !max-w-none",
              "flex flex-col shadow-xl"
            )}
          >
            <SheetHeader className="pb-6 border-b px-6 pt-6">
              <SheetTitle className="text-xl font-semibold">
                Add New Patient
              </SheetTitle>
              <SheetDescription className="text-sm text-muted-foreground mt-1">
                Enter the patient&apos;s information to add them to the system.
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-6">
              <div className="grid gap-6 py-6">
                {/* Personal Information Section */}
                <div className="grid gap-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-sm font-medium text-foreground/80 uppercase tracking-wide">
                      Personal Information
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label
                        htmlFor="firstName"
                        className="text-sm font-medium"
                      >
                        First Name *
                      </Label>
                      <Input
                        id="firstName"
                        placeholder="John"
                        className="h-10"
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="lastName" className="text-sm font-medium">
                        Last Name *
                      </Label>
                      <Input id="lastName" placeholder="Doe" className="h-10" />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label
                      htmlFor="dateOfBirth"
                      className="text-sm font-medium"
                    >
                      Date of Birth *
                    </Label>
                    <div className="relative" ref={calendarRef}>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full h-10 justify-start text-left font-normal",
                          !dateOfBirth && "text-muted-foreground"
                        )}
                        onClick={() => setShowCalendar(!showCalendar)}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateOfBirth ? (
                          format(dateOfBirth, "dd/MM/yyyy")
                        ) : (
                          <span>Pick a date</span>
                        )}
                      </Button>
                      {showCalendar && (
                        <div className="absolute top-full left-0 z-50 mt-2 bg-background border rounded-lg shadow-lg">
                          <Calendar
                            mode="single"
                            selected={dateOfBirth}
                            onSelect={(date) => {
                              setDateOfBirth(date);
                              setShowCalendar(false);
                            }}
                            disabled={(date) =>
                              date > new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                            className="rounded-md border"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Contact Information Section */}
                <div className="grid gap-4">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-sm font-medium text-foreground/80 uppercase tracking-wide">
                      Contact Information
                    </h3>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="email" className="text-sm font-medium">
                      Email Address *
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="john.doe@example.com"
                      className="h-10"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-4">
                    <div className="grid gap-2">
                      <Label
                        htmlFor="countryCode"
                        className="text-sm font-medium"
                      >
                        Country Code *
                      </Label>
                      <Input
                        id="countryCode"
                        type="tel"
                        placeholder="+1"
                        className="h-10"
                        maxLength={4}
                      />
                    </div>

                    <div className="grid gap-2 col-span-3">
                      <Label
                        htmlFor="phoneNumber"
                        className="text-sm font-medium"
                      >
                        Phone Number *
                      </Label>
                      <Input
                        id="phoneNumber"
                        type="tel"
                        placeholder="(555) 123-4567"
                        className="h-10"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4">
                    <Label className="text-sm font-medium">Address</Label>

                    <div className="grid gap-3">
                      <div className="grid gap-2">
                        <Label
                          htmlFor="addressLine1"
                          className="text-xs text-muted-foreground"
                        >
                          Address Line 1 *
                        </Label>
                        <Input
                          id="addressLine1"
                          placeholder="123 Main Street"
                          className="h-10"
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label
                          htmlFor="addressLine2"
                          className="text-xs text-muted-foreground"
                        >
                          Address Line 2
                        </Label>
                        <Input
                          id="addressLine2"
                          placeholder="Apt, Suite, Unit, Building (Optional)"
                          className="h-10"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-2">
                          <Label
                            htmlFor="city"
                            className="text-xs text-muted-foreground"
                          >
                            City *
                          </Label>
                          <Input
                            id="city"
                            placeholder="New York"
                            className="h-10"
                          />
                        </div>

                        <div className="grid gap-2">
                          <Label
                            htmlFor="state"
                            className="text-xs text-muted-foreground"
                          >
                            State/Province *
                          </Label>
                          <Input id="state" placeholder="NY" className="h-10" />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-2">
                          <Label
                            htmlFor="postalCode"
                            className="text-xs text-muted-foreground"
                          >
                            Postal Code *
                          </Label>
                          <Input
                            id="postalCode"
                            placeholder="10001"
                            className="h-10"
                          />
                        </div>

                        <div className="grid gap-2">
                          <Label
                            htmlFor="country"
                            className="text-xs text-muted-foreground"
                          >
                            Country *
                          </Label>
                          <Input
                            id="country"
                            placeholder="United States"
                            className="h-10"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Emergency Contact Section */}
                <div className="grid gap-4">
                  <div className="flex items-center gap-2">
                    <Contact className="h-4 w-4 text-muted-foreground" />
                    <h3 className="text-sm font-medium text-foreground/80 uppercase tracking-wide">
                      Emergency Contact
                    </h3>
                  </div>

                  <div className="grid gap-4">
                    <div className="grid gap-2">
                      <Label
                        htmlFor="emergencyName"
                        className="text-sm font-medium"
                      >
                        Contact Name
                      </Label>
                      <Input
                        id="emergencyName"
                        placeholder="Jane Doe"
                        className="h-10"
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-4">
                      <div className="grid gap-2">
                        <Label
                          htmlFor="emergencyCountryCode"
                          className="text-sm font-medium"
                        >
                          Country Code *
                        </Label>
                        <Input
                          id="emergencyCountryCode"
                          type="tel"
                          placeholder="+1"
                          className="h-10"
                          maxLength={4}
                        />
                      </div>

                      <div className="grid gap-2 col-span-3">
                        <Label
                          htmlFor="emergencyPhone"
                          className="text-sm font-medium"
                        >
                          Phone Number *
                        </Label>
                        <Input
                          id="emergencyPhone"
                          type="tel"
                          placeholder="(555) 987-6543"
                          className="h-10"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t pt-6 mt-auto px-6 pb-6">
              <div className="flex justify-between items-center">
                <p className="text-xs text-muted-foreground">
                  * Required fields
                </p>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setIsOpen(false)}
                    className="h-10 px-6"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      // Handle form submission here
                      console.log("Adding patient...");
                      setIsOpen(false);
                    }}
                    className="h-10 px-6 bg-primary hover:bg-primary/90"
                  >
                    Add Patient
                  </Button>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="grid gap-4">
        <div className="p-4 border rounded-lg">
          <h2 className="text-lg font-semibold mb-2">
            Patient Analytics Overview
          </h2>
          <p className="text-muted-foreground">
            This is where your analytics dashboard will be displayed.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
