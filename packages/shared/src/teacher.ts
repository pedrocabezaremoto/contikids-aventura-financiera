export interface TeacherSection {
  id: number;
  code: string;
  grade: string;
  schoolTerm: string;
}

export interface TeacherDashboard {
  totalStudents: number;
  groupProgressPercent: number;
  averageWeeklySeconds: number;
  hardestModule: { code: string; title: string } | null;
}
