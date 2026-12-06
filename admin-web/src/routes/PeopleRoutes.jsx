import { Route } from 'react-router-dom';
import Soon from '../components/Soon';
import StudentListPage from '../pages/students/StudentListPage';
import TeacherListPage from '../pages/teachers/TeacherListPage';
import TeacherPermissionsPage from '../pages/teachers/TeacherPermissionsPage';

export default function PeopleRoutes() {
  return (
    <>
      <Route path="/students" element={<StudentListPage />} />
      <Route path="/teachers" element={<TeacherListPage />} />
      <Route path="/teacher-permissions" element={<TeacherPermissionsPage />} />
    </>
  );
}
