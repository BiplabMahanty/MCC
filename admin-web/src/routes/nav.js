import {
  LayoutDashboard,
  BarChart2,
  Users,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Layers,
  BookMarked,
  ClipboardCheck,
  FileText,
  CalendarDays,
  ClipboardList,
  Bell,
  FileBarChart,
  Boxes,
} from 'lucide-react';

export const NAV = [
  {
    section: 'Dashboard',
    items: [
      { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Analytics', path: '/dashboard/analytics', icon: BarChart2 },
    ],
  },
  {
    section: 'People',
    items: [
      { label: 'Students', path: '/students', icon: Users },
      { label: 'Teachers', path: '/teachers', icon: GraduationCap },
      { label: 'Teacher Permissions', path: '/teacher-permissions', icon: ShieldCheck },
    ],
  },
  {
    section: 'Academic',
    items: [
      { label: 'Courses', path: '/courses', icon: BookOpen },
      { label: 'Batches', path: '/batches', icon: Layers },
      { label: 'Subjects', path: '/subjects', icon: BookMarked },
      { label: 'Chapters', path: '/chapters', icon: BookMarked },
    ],
  },
  {
    section: 'Exams',
    items: [
      { label: 'Exams', path: '/exams', icon: ClipboardCheck },
      { label: 'Questions', path: '/questions', icon: FileText },
      { label: 'Question Sets', path: '/question-sets', icon: Boxes },
    ],
  },
  {
    section: 'Operations',
    items: [
      { label: 'Schedule', path: '/schedule', icon: CalendarDays },
      { label: 'Attendance', path: '/attendance', icon: ClipboardList },
      { label: 'Notifications', path: '/notifications', icon: Bell },
      { label: 'Notification Settings', path: '/notifications/settings', icon: Bell },
    ],
  },
  {
    section: 'Reports',
    items: [{ label: 'Reports', path: '/reports', icon: FileBarChart }],
  },
];
