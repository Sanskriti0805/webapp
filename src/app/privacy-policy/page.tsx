"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Shield,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Lock,
  Database,
  Users,
  FileText,
  Bell,
  Eye,
  UserCheck,
  RefreshCw,
  Mail,
  Zap,
  Sparkles,
} from "lucide-react";
import { motion } from "framer-motion";
import { Logo } from "@/components/ui/logo";
import { useState } from "react";

const sections = [
  {
    id: "definitions",
    icon: FileText,
    title: "Definitions",
    gradient: "from-blue-600 to-cyan-600",
    bgGradient: "from-blue-50 to-cyan-100",
    content: (
      <div className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          {[
            {
              term: "Clinix",
              definition: "The OPD management solution offered by LivConnect.",
            },
            {
              term: "Provider",
              definition:
                "Hospitals, clinics, and healthcare organizations that use Clinix to manage outpatient workflows.",
            },
            {
              term: "Patient",
              definition:
                "An individual who fills out the patient form and interacts with the Provider using Clinix Services.",
            },
            {
              term: "Personal Information",
              definition:
                "Any information provided by the patient during form filling, including name, contact information, health-related information, and appointment details.",
            },
            {
              term: "SMS Interaction",
              definition:
                "Communication initiated through authorized SMS channels for appointment booking, reminders, updates, or cancellations.",
            },
            {
              term: "Services",
              definition:
                "OPD management tools, patient appointment workflows, and SMS communication functionalities provided by Clinix.",
            },
          ].map((item, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.03, y: -5 }}
              className="p-6 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border-2 border-blue-200/50 backdrop-blur-xl hover:border-blue-300 transition-all shadow-lg hover:shadow-xl"
            >
              <strong className="text-blue-700 font-bold text-lg block mb-2">
                {item.term}
              </strong>
              <p className="text-slate-700 leading-relaxed">{item.definition}</p>
            </motion.div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "collection",
    icon: Database,
    title: "Information We Collect",
    gradient: "from-emerald-600 to-teal-600",
    bgGradient: "from-emerald-50 to-teal-100",
    content: (
      <div className="space-y-6">
        <p className="text-slate-700 leading-relaxed text-lg">
          Clinix collects information solely for enabling OPD-related interactions
          between the Provider and the Patient.
        </p>

        <div className="space-y-6">
          <motion.div
            whileHover={{ scale: 1.01 }}
            className="p-8 rounded-3xl bg-gradient-to-br from-emerald-50 to-green-100 border-2 border-emerald-200/50 backdrop-blur-xl shadow-xl"
          >
            <h4 className="font-bold text-slate-800 text-xl mb-6 flex items-center">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center mr-3 shadow-lg">
                <Users className="h-6 w-6 text-white" />
              </div>
              Patient Information
            </h4>
            <p className="text-slate-700 mb-4 font-medium">
              Provided directly by the patient during form filling:
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {["Name", "Phone number", "Gender", "Age", "Health concern", "Preferred appointment date/time"].map(
                (item, i) => (
                  <motion.div
                    key={i}
                    whileHover={{ x: 5 }}
                    className="flex items-center space-x-3 p-4 rounded-xl bg-white/70 backdrop-blur-sm border border-emerald-200"
                  >
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                    <span className="text-slate-700 font-medium">{item}</span>
                  </motion.div>
                )
              )}
            </div>
            <div className="mt-6 p-6 rounded-2xl bg-gradient-to-r from-emerald-100 to-teal-100 border-2 border-emerald-300">
              <p className="text-emerald-900 italic font-semibold flex items-start">
                <Sparkles className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" />
                Only patients who explicitly provide their information and opt-in to
                receive SMS communication will be contacted via SMS.
              </p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.01 }}
            className="p-8 rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-100 border-2 border-blue-200/50 backdrop-blur-xl shadow-xl"
          >
            <h4 className="font-bold text-slate-800 text-xl mb-6 flex items-center">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mr-3 shadow-lg">
                <Bell className="h-6 w-6 text-white" />
              </div>
              Appointment & Interaction Data
            </h4>
            <div className="space-y-3">
              {[
                "Appointment booking and cancellation details",
                "SMS delivery status",
                "Interaction timestamps",
                "Provider-selected configurations",
              ].map((item, i) => (
                <motion.div
                  key={i}
                  whileHover={{ x: 5 }}
                  className="flex items-start space-x-3 p-4 rounded-xl bg-white/70 backdrop-blur-sm border border-blue-200"
                >
                  <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-700 font-medium">{item}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.01 }}
            className="p-8 rounded-3xl bg-gradient-to-br from-purple-50 to-violet-100 border-2 border-purple-200/50 backdrop-blur-xl shadow-xl"
          >
            <h4 className="font-bold text-slate-800 text-xl mb-6 flex items-center">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center mr-3 shadow-lg">
                <Eye className="h-6 w-6 text-white" />
              </div>
              Technical Information (Minimal)
            </h4>
            <p className="text-slate-700 mb-4 font-medium">
              To ensure reliable SMS and appointment functionality:
            </p>
            <div className="space-y-3">
              {["Device type (if applicable)", "IP-based metadata (non-identifiable)"].map(
                (item, i) => (
                  <motion.div
                    key={i}
                    whileHover={{ x: 5 }}
                    className="flex items-start space-x-3 p-4 rounded-xl bg-white/70 backdrop-blur-sm border border-purple-200"
                  >
                    <CheckCircle2 className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-700 font-medium">{item}</span>
                  </motion.div>
                )
              )}
            </div>
          </motion.div>
        </div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className="p-8 rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 shadow-2xl shadow-blue-300/50"
        >
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-xl flex items-center justify-center flex-shrink-0">
              <Shield className="h-7 w-7 text-white" />
            </div>
            <p className="font-bold text-white text-xl leading-relaxed">
              Clinix does not collect or store medical records, treatment history, or
              any clinical data beyond what is essential for booking appointments.
            </p>
          </div>
        </motion.div>
      </div>
    ),
  },
  {
    id: "usage",
    icon: CheckCircle2,
    title: "How We Use Information",
    gradient: "from-purple-600 to-pink-600",
    bgGradient: "from-purple-50 to-pink-100",
    content: (
      <div className="space-y-6">
        <p className="text-slate-700 leading-relaxed text-lg">
          Clinix uses collected information only for the following purposes:
        </p>

        <div className="grid gap-6">
          {[
            {
              title: "To Facilitate Appointments",
              icon: Bell,
              gradient: "from-blue-500 to-cyan-600",
              bgGradient: "from-blue-50 to-cyan-100",
              points: [
                "Booking, rescheduling, and cancellation",
                "Sending appointment confirmations and reminders",
                "Notifying patients of changes or provider updates via SMS",
              ],
            },
            {
              title: "To Communicate With Patients (SMS only)",
              icon: Mail,
              gradient: "from-emerald-500 to-teal-600",
              bgGradient: "from-emerald-50 to-teal-100",
              points: [
                "Only patients who opt-in will receive SMS communication",
                "No promotional messages are sent without explicit consent",
              ],
            },
            {
              title: "To Enable Provider Operations",
              icon: Users,
              gradient: "from-purple-500 to-violet-600",
              bgGradient: "from-purple-50 to-violet-100",
              points: [
                "Allowing the Provider to view, manage, and act on patient appointment requests",
              ],
            },
            {
              title: "To Maintain System Reliability",
              icon: Shield,
              gradient: "from-orange-500 to-red-600",
              bgGradient: "from-orange-50 to-red-100",
              points: [
                "Monitoring SMS delivery",
                "Preventing spam and misuse",
                "Ensuring service uptime and accuracy",
              ],
            },
          ].map((item, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.02, x: 10 }}
              className={`p-8 rounded-3xl bg-gradient-to-br ${item.bgGradient} border-2 border-white/50 backdrop-blur-xl shadow-xl hover:shadow-2xl transition-all`}
            >
              <h4 className="font-bold text-slate-800 text-xl mb-6 flex items-center">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center mr-3 shadow-lg`}>
                  <item.icon className="h-6 w-6 text-white" />
                </div>
                {item.title}
              </h4>
              <div className="space-y-3">
                {item.points.map((point, j) => (
                  <motion.div
                    key={j}
                    whileHover={{ x: 5 }}
                    className="flex items-start space-x-3 p-4 rounded-xl bg-white/70 backdrop-blur-sm border border-white/50"
                  >
                    <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-700 font-medium">{point}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className="p-8 rounded-3xl bg-gradient-to-r from-amber-50 to-orange-100 border-2 border-amber-300"
        >
          <div className="flex items-start space-x-4">
            <Zap className="h-8 w-8 text-amber-600 flex-shrink-0 mt-1" />
            <p className="font-bold text-amber-900 text-xl">
              ⚠️ Clinix does not use patient data for analytics, marketing, AI training,
              or profiling.
            </p>
          </div>
        </motion.div>
      </div>
    ),
  },
  {
    id: "sharing",
    icon: UserCheck,
    title: "Data Ownership & Sharing",
    gradient: "from-orange-600 to-red-600",
    bgGradient: "from-orange-50 to-red-100",
    content: (
      <div className="space-y-6">
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="p-8 rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-100 border-2 border-blue-200/50 backdrop-blur-xl shadow-xl"
        >
          <h4 className="font-bold text-slate-800 text-xl mb-4">1. Data Ownership</h4>
          <div className="space-y-3">
            {[
              "All patient data belongs exclusively to the Provider",
              "Clinix acts only as a technical facilitator",
            ].map((item, i) => (
              <motion.div
                key={i}
                whileHover={{ x: 5 }}
                className="flex items-start space-x-3 p-4 rounded-xl bg-white/70 backdrop-blur-sm border border-blue-200"
              >
                <CheckCircle2 className="h-6 w-6 text-blue-600 mt-0.5 flex-shrink-0" />
                <span className="text-slate-700 text-lg font-medium">{item}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.01 }}
          className="p-8 rounded-3xl bg-gradient-to-br from-emerald-50 to-green-100 border-2 border-emerald-200/50 backdrop-blur-xl shadow-xl"
        >
          <h4 className="font-bold text-slate-800 text-xl mb-4">2. Data Sharing</h4>
          <p className="text-slate-700 mb-6 text-lg">
            Clinix shares patient-provided information <strong>only</strong> with the
            Provider the patient is interacting with.
          </p>
          <div className="p-6 rounded-2xl bg-gradient-to-r from-red-50 to-rose-100 border-2 border-red-200">
            <p className="text-slate-800 font-bold mb-4 text-lg">
              No patient information is ever shared with:
            </p>
            <div className="space-y-2">
              {[
                "Third-party advertisers",
                "Data brokers",
                "External analytics companies",
              ].map((item, i) => (
                <div key={i} className="flex items-center space-x-3 text-slate-700 font-medium">
                  <span className="text-red-600 font-bold text-2xl">✗</span>
                  <span className="text-lg">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.01 }}
          className="p-8 rounded-3xl bg-gradient-to-br from-purple-50 to-violet-100 border-2 border-purple-200/50 backdrop-blur-xl shadow-xl"
        >
          <h4 className="font-bold text-slate-800 text-xl mb-4">
            3. Third-Party Service Providers
          </h4>
          <p className="text-slate-700 mb-6 text-lg">
            Clinix uses trusted SMS gateway partners solely to deliver
            appointment-related messages.
          </p>
          <div className="space-y-3">
            {[
              "Partners receive only phone number and message content for SMS delivery",
              "No health-related or sensitive personal information is shared",
              "Clinix does not store patient data beyond what is needed for SMS dispatch",
            ].map((item, i) => (
              <motion.div
                key={i}
                whileHover={{ x: 5 }}
                className="flex items-start space-x-3 p-4 rounded-xl bg-white/70 backdrop-blur-sm border border-purple-200"
              >
                <CheckCircle2 className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                <span className="text-slate-700 font-medium">{item}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    ),
  },
  {
    id: "storage",
    icon: Database,
    title: "Data Storage & Retention",
    gradient: "from-cyan-600 to-blue-600",
    bgGradient: "from-cyan-50 to-blue-100",
    content: (
      <div className="space-y-4">
        <p className="text-slate-700 leading-relaxed text-lg mb-6">
          Clinix follows a <strong className="text-blue-600">minimal data retention model</strong>:
        </p>
        <div className="grid gap-4">
          {[
            "Patient data collected through forms is immediately forwarded to the Provider",
            "Clinix does not permanently store or retain patient records",
            "Temporary logs required for SMS delivery or system reliability are retained only for troubleshooting and compliance requirements, after which they are securely deleted",
            "Providers may maintain and store patient data according to their own internal policies and regulations",
          ].map((item, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.02, x: 10 }}
              className="flex items-start space-x-4 p-6 rounded-2xl bg-gradient-to-br from-cyan-50 to-blue-100 border-2 border-cyan-200/50 backdrop-blur-xl shadow-lg hover:shadow-xl transition-all"
            >
              <Database className="h-6 w-6 text-cyan-600 mt-1 flex-shrink-0" />
              <span className="text-slate-700 text-lg font-medium">{item}</span>
            </motion.div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "security",
    icon: Lock,
    title: "Security of Information",
    gradient: "from-emerald-600 to-green-600",
    bgGradient: "from-emerald-50 to-green-100",
    content: (
      <div className="space-y-6">
        <p className="text-slate-700 leading-relaxed text-lg mb-6">
          We implement reasonable administrative and technical safeguards:
        </p>
        <div className="grid sm:grid-cols-2 gap-6">
          {[
            { icon: Lock, title: "Encrypted data transfer", gradient: "from-blue-500 to-cyan-600" },
            { icon: Shield, title: "Controlled access to systems", gradient: "from-emerald-500 to-teal-600" },
            { icon: Bell, title: "Secure SMS gateway integrations", gradient: "from-purple-500 to-violet-600" },
            { icon: Eye, title: "Regular audits and security monitoring", gradient: "from-orange-500 to-red-600" },
          ].map((item, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.05, y: -5 }}
              className={`p-8 rounded-3xl bg-gradient-to-br ${item.gradient} bg-opacity-10 border-2 border-white/50 backdrop-blur-xl shadow-xl hover:shadow-2xl transition-all`}
            >
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${item.gradient} flex items-center justify-center mb-4 shadow-lg`}>
                <item.icon className="h-8 w-8 text-white" />
              </div>
              <p className="font-bold text-slate-800 text-lg">{item.title}</p>
            </motion.div>
          ))}
        </div>
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="p-8 rounded-3xl bg-gradient-to-br from-slate-50 to-gray-100 border-2 border-slate-200/50 backdrop-blur-xl"
        >
          <p className="text-slate-700 text-lg">
            Since Providers own all data, they are responsible for maintaining the
            security and confidentiality of patient information within their systems.
          </p>
        </motion.div>
      </div>
    ),
  },
  {
    id: "rights",
    icon: UserCheck,
    title: "Patient Rights",
    gradient: "from-pink-600 to-rose-600",
    bgGradient: "from-pink-50 to-rose-100",
    content: (
      <motion.div
        whileHover={{ scale: 1.01 }}
        className="p-8 rounded-3xl bg-gradient-to-br from-pink-50 to-rose-100 border-2 border-pink-200/50 backdrop-blur-xl shadow-xl"
      >
        <p className="text-slate-700 text-lg leading-relaxed mb-4">
          Since Clinix does not retain patient data, all rights and requests—such as
          data correction, deletion, or access—must be directed to the{" "}
          <strong className="text-pink-700">Provider</strong> who collected the information.
        </p>
        <p className="text-slate-700 text-lg leading-relaxed">
          Clinix will assist Providers in fulfilling lawful rights requests where
          applicable.
        </p>
      </motion.div>
    ),
  },
  {
    id: "changes",
    icon: RefreshCw,
    title: "Changes to This Privacy Policy",
    gradient: "from-indigo-600 to-blue-600",
    bgGradient: "from-indigo-50 to-blue-100",
    content: (
      <div className="space-y-4">
        {[
          "We may update this Privacy Policy from time to time.",
          "Any significant changes will be communicated via updated documentation on our official channels.",
          "Continued use of the Services after changes are posted indicates acceptance of the updated policy.",
        ].map((item, i) => (
          <motion.div
            key={i}
            whileHover={{ scale: 1.02, x: 10 }}
            className="flex items-start space-x-4 p-6 rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-100 border-2 border-indigo-200/50 backdrop-blur-xl shadow-lg hover:shadow-xl transition-all"
          >
            <RefreshCw className="h-6 w-6 text-indigo-600 mt-1 flex-shrink-0" />
            <span className="text-slate-700 text-lg font-medium">{item}</span>
          </motion.div>
        ))}
      </div>
    ),
  },
];

export default function PrivacyPolicy() {
  const [openSections, setOpenSections] = useState<string[]>(["definitions"]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Futuristic Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e0e7ff_1px,transparent_1px),linear-gradient(to_bottom,#e0e7ff_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />
        
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            x: [0, 30, 0],
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-20 right-20 w-96 h-96 bg-gradient-to-br from-blue-200/40 to-indigo-300/40 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1, 1.3, 1],
            x: [0, -40, 0],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-20 left-20 w-[500px] h-[500px] bg-gradient-to-br from-purple-200/40 to-pink-300/40 rounded-full blur-3xl"
        />
      </div>

      {/* Navigation */}
      <motion.nav
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="sticky top-0 z-50 border-b border-indigo-200/50 backdrop-blur-2xl bg-white/70 shadow-lg shadow-indigo-100/50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link href="/landing-page" className="flex items-center space-x-3 group">
              <motion.div
                whileHover={{ scale: 1.1, rotate: 360 }}
                transition={{ duration: 0.6 }}
              >
                <Logo size="sm" />
              </motion.div>
            </Link>
            <Link href="/landing-page">
              <Button variant="outline" size="sm" className="border-2 border-blue-500/50 text-blue-600 hover:bg-blue-50">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center space-y-8"
          >
            <div className="inline-flex items-center space-x-2 px-6 py-3 rounded-full border-2 border-blue-300/50 bg-white/80 backdrop-blur-xl">
              <Shield className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-bold text-blue-700">
                Your Privacy is Paramount
              </span>
            </div>
            <h1 className="text-6xl sm:text-7xl lg:text-8xl font-black leading-none">
              <span className="block text-slate-800 mb-4">Privacy</span>
              <span className="block bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Policy
              </span>
            </h1>
            <p className="text-2xl text-slate-600 max-w-2xl mx-auto font-semibold">
              Clinix by LivConnect
            </p>
            <div className="flex items-center justify-center space-x-4 text-sm text-slate-500">
              <span>Effective: November 22, 2025</span>
              <span>•</span>
              <span>Last Updated: November 22, 2025</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Introduction */}
      <section className="relative pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
          >
            <Card className="relative overflow-hidden bg-white/80 backdrop-blur-xl border-2 border-indigo-200/50 rounded-3xl shadow-2xl shadow-indigo-200/50">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-indigo-100/50" />
              <CardContent className="relative p-12">
                <div className="flex items-start space-x-6">
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 360 }}
                    transition={{ duration: 0.6 }}
                    className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-2xl shadow-blue-300/50"
                  >
                    <Shield className="h-10 w-10 text-white" />
                  </motion.div>
                  <div className="space-y-6">
                    <h2 className="text-4xl font-black text-slate-800">Introduction</h2>
                    <p className="text-lg text-slate-700 leading-relaxed">
                      Clinix by LivConnect (&quot;Clinix,&quot; &quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) is
                      committed to protecting patient and provider privacy. This Privacy
                      Policy explains how Clinix collects, uses, discloses, and safeguards
                      information when healthcare units and organizations (&quot;Providers&quot;)
                      use our OPD (Outpatient Department) management services (&quot;the
                      Services&quot;).
                    </p>
                    <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-100 to-indigo-100 border-2 border-blue-300">
                      <p className="text-slate-800 font-bold text-lg">
                        By using the Services, you agree to the terms described in this
                        Privacy Policy.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Collapsible Sections */}
      <section className="relative pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {sections.map((section, index) => (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + index * 0.05, duration: 0.6 }}
            >
              <Collapsible
                open={openSections.includes(section.id)}
                onOpenChange={() => toggleSection(section.id)}
              >
                <Card className="relative overflow-hidden bg-white/80 backdrop-blur-xl border-2 border-indigo-200/50 hover:border-indigo-300 transition-all rounded-3xl shadow-xl hover:shadow-2xl">
                  <CollapsibleTrigger className="w-full">
                    <div className="p-8 cursor-pointer hover:bg-indigo-50/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-6">
                          <motion.div
                            whileHover={{ scale: 1.1, rotate: 10 }}
                            className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${section.gradient} flex items-center justify-center shadow-xl`}
                          >
                            <section.icon className="h-7 w-7 text-white" />
                          </motion.div>
                          <h3 className={`text-2xl sm:text-3xl font-bold text-left bg-gradient-to-r ${section.gradient} bg-clip-text text-transparent`}>
                            {section.title}
                          </h3>
                        </div>
                        <motion.div
                          animate={{ rotate: openSections.includes(section.id) ? 180 : 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ChevronDown className="h-7 w-7 text-slate-500" />
                        </motion.div>
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="px-8 pb-8">
                      {section.content}
                    </div>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            </motion.div>
          ))}

          {/* Contact Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.8 }}
          >
            <Card className="relative overflow-hidden rounded-3xl border-0 shadow-2xl shadow-blue-300/50">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600" />
              <CardContent className="relative p-12 lg:p-16">
                <div className="flex flex-col lg:flex-row items-start lg:items-center gap-8">
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 360 }}
                    transition={{ duration: 0.8 }}
                    className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-xl flex items-center justify-center flex-shrink-0 shadow-2xl shadow-white/30"
                  >
                    <Mail className="h-12 w-12 text-white" />
                  </motion.div>
                  <div className="flex-1 space-y-6 text-white">
                    <h2 className="text-4xl font-black">Contact Us</h2>
                    <p className="text-xl text-blue-100 leading-relaxed">
                      For any questions or concerns about this Privacy Policy or our
                      privacy practices:
                    </p>
                    <div className="p-8 rounded-3xl bg-white/10 backdrop-blur-xl border-2 border-white/20">
                      <p className="font-bold text-2xl mb-4">Clinix by LivConnect</p>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <Mail className="h-6 w-6" />
                          <a
                            href="mailto:admin@sanvro.com"
                            className="text-lg underline hover:text-blue-200 transition-colors"
                          >
                            admin@sanvro.com
                          </a>
                        </div>
                        <p className="text-blue-100 text-base mt-4">
                          We are committed to addressing your privacy concerns promptly
                          and transparently.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Back Button */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 0.6 }}
            className="text-center pt-12"
          >
            <Link href="/landing-page">
              <Button
                size="lg"
                className="group relative px-12 py-8 text-xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:shadow-2xl hover:shadow-blue-500/50 transition-all duration-300 border-0"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500 opacity-0 group-hover:opacity-100 blur-xl transition-opacity" />
                <div className="relative flex items-center">
                  <ArrowLeft className="mr-2 h-6 w-6" />
                  Back to Home
                </div>
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-indigo-200/50 bg-white/60 backdrop-blur-xl py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-sm">
              © 2025 Clinix by LivConnect. All rights reserved.
            </p>
            <div className="flex items-center space-x-6 text-sm">
              {[
                { icon: Shield, label: "HIPAA Compliant" },
                { icon: Lock, label: "Encrypted" },
                { icon: CheckCircle2, label: "Secure" },
              ].map((item, i) => (
                <div key={i} className="flex items-center space-x-2 text-slate-600">
                  <item.icon className="h-4 w-4 text-blue-600" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
