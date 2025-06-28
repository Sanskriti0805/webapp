"use client";

import * as React from "react";
import {
  Calendar,
  CreditCard,
  FileText,
  Heart,
  Hospital,
  LayoutDashboard,
  Users,
  Activity,
  Pill,
  Clock,
  BookOpen,
  UserCog,
  Settings,
  HelpCircle,
  Search,
} from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";

import { NavMain } from "@/components/nav-main";
import { NavProjects } from "@/components/nav-projects";
import { NavUser } from "@/components/nav-user";
import { TeamSwitcher } from "@/components/team-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

const data = {
  user: {
    name: "Dr. Sarah Johnson",
    email: "sarah.johnson@clinic.com",
  },
  clinics: [
    {
      name: "Main Clinic",
      logo: Hospital,
      plan: "Premium",
      isActive: true,
    },
    {
      name: "Downtown Branch",
      logo: Heart,
      plan: "Standard",
    },
    {
      name: "Emergency Care",
      logo: Activity,
      plan: "Professional",
    },
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: LayoutDashboard,
      iconClass: "sidebar-icon-dashboard",
      items: [
        {
          title: "Overview",
          url: "/dashboard/overview",
          isActive: true,
        },
        {
          title: "Analytics",
          url: "/dashboard/analytics",
        },
      ],
    },
    {
      title: "Patient Management",
      url: "/dashboard/patients",
      icon: Users,
      iconClass: "sidebar-icon-patients",
      items: [
        {
          title: "All Patients",
          url: "/dashboard/patients",
        },
        {
          title: "Patient Records",
          url: "/dashboard/patients/records",
        },
      ],
    },
    {
      title: "Appointments",
      url: "/dashboard/appointments",
      icon: Calendar,
      iconClass: "sidebar-icon-appointments",
      items: [
        {
          title: "Consultation",
          url: "/dashboard/appointments/consultation",
        },
        {
          title: "Calendar",
          url: "/dashboard/appointments/calendar",
        },
      ],
    },
    {
      title: "Medical Records",
      url: "/dashboard/records",
      icon: FileText,
      iconClass: "sidebar-icon-records",
      items: [
        {
          title: "Patient History",
          url: "/dashboard/records/history",
        },
        {
          title: "Lab Reports",
          url: "/dashboard/records/lab",
        },
        {
          title: "Prescriptions",
          url: "/dashboard/records/prescriptions",
        },
      ],
    },
  ],
  clinicModules: [
    {
      name: "Billing & Payments",
      url: "/dashboard/billing",
      icon: CreditCard,
      iconClass: "sidebar-icon-billing",
    },
    {
      name: "Tasks & Reminders",
      url: "/dashboard/tasks",
      icon: Clock,
      iconClass: "sidebar-icon-tasks",
    },
    {
      name: "Pharmacy",
      url: "/dashboard/pharmacy",
      icon: Pill,
      iconClass: "sidebar-icon-pharmacy",
    },
    {
      name: "Reports",
      url: "/dashboard/reports",
      icon: BookOpen,
      iconClass: "sidebar-icon-reports",
    },
    {
      name: "Staff Management",
      url: "/dashboard/staff",
      icon: UserCog,
      iconClass: "sidebar-icon-staff",
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { state, toggleSidebar, isMobile } = useSidebar();
  const router = useRouter();

  const footerVariants = {
    expanded: {
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.4,
      },
    },
    collapsed: {
      transition: {
        staggerChildren: 0.05,
        staggerDirection: -1,
      },
    },
  };

  const footerItemVariants = {
    expanded: {
      opacity: 1,
      x: 0,
      transition: {
        type: "spring" as const,
        stiffness: 300,
        damping: 24,
      },
    },
    collapsed: {
      opacity: 0,
      x: -20,
      transition: {
        type: "spring" as const,
        stiffness: 300,
        damping: 24,
      },
    },
  };

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.clinics} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavProjects projects={data.clinicModules} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {state === "expanded" ? (
            <AnimatePresence mode="wait">
              <motion.div
                key="footer-expanded"
                variants={footerVariants}
                initial="collapsed"
                animate="expanded"
                exit="collapsed"
              >
                <motion.div variants={footerItemVariants}>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/settings">
                        <Settings className="sidebar-icon-settings" />
                        Settings
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </motion.div>
                <motion.div variants={footerItemVariants}>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/help">
                        <HelpCircle className="sidebar-icon-help" />
                        Get Help
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </motion.div>
                <motion.div variants={footerItemVariants}>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/search">
                        <Search className="sidebar-icon-search" />
                        Search
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          ) : (
            // Collapsed state - show only icons
            <>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Settings">
                  <Link
                    href="/settings"
                    onClick={(e) => {
                      if (!isMobile) {
                        e.preventDefault();
                        toggleSidebar();
                        setTimeout(() => {
                          router.push("/settings");
                        }, 100);
                      }
                    }}
                  >
                    <Settings className="sidebar-icon-settings" />
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Get Help">
                  <Link
                    href="/help"
                    onClick={(e) => {
                      if (!isMobile) {
                        e.preventDefault();
                        toggleSidebar();
                        setTimeout(() => {
                          router.push("/help");
                        }, 100);
                      }
                    }}
                  >
                    <HelpCircle className="sidebar-icon-help" />
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Search">
                  <Link
                    href="/search"
                    onClick={(e) => {
                      if (!isMobile) {
                        e.preventDefault();
                        toggleSidebar();
                        setTimeout(() => {
                          router.push("/search");
                        }, 100);
                      }
                    }}
                  >
                    <Search className="sidebar-icon-search" />
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </>
          )}
        </SidebarMenu>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
