// Master list of every course offered, built from the same data files
// used by the All Programmes page. Each entry carries a duration so the
// application form can auto-fill the field on selection.

import { bachelorProgramsData } from './bachelorPrograms';
import { masterProgramsData } from './masterPrograms';
import { phdProgramsData } from './phdPrograms';
import { diplomaProgramsData } from './diplomaPrograms';
import { certificateProgramsFullData } from './certificatePrograms';
import { trainingProgramsFullData } from './trainingPrograms';
import { processedShortCourses } from './constants';

export interface MasterCourse {
  code: string;
  title: string;
  category: string; // Degree / Diploma / Certificate / Training / Short Course
  level: string;    // Bachelor / Master / Ph.D / Diploma / Certificate / Training / Short Course
  duration: string;
}

const list: MasterCourse[] = [];

const pushFlat = (
  data: Record<string, { code: string; title: string; duration?: string }[]>,
  category: string,
  level: string,
  defaultDuration: string,
) => {
  Object.entries(data).forEach(([, items]) => {
    items.forEach((p) => {
      list.push({
        code: p.code,
        title: p.title,
        category,
        level,
        duration: p.duration || defaultDuration,
      });
    });
  });
};

pushFlat(bachelorProgramsData, 'Degree', 'Bachelor', '4 Years');
pushFlat(masterProgramsData, 'Degree', 'Master', '2 Years');
pushFlat(phdProgramsData, 'Degree', 'Ph.D', '3-4 Years');
pushFlat(diplomaProgramsData, 'Diploma', 'Diploma', '12 Months');
pushFlat(certificateProgramsFullData, 'Certificate', 'Certificate', '6 Months');
pushFlat(trainingProgramsFullData, 'Training', 'Training', '4 Weeks');
Object.values(processedShortCourses)
  .flat()
  .forEach((p) =>
    list.push({
      code: p.code,
      title: p.title,
      category: 'Short Course',
      level: 'Short Course',
      duration: '6 Weeks',
    }),
  );

export const allCoursesMaster: MasterCourse[] = list;

export const findCourseByTitle = (title: string): MasterCourse | undefined =>
  allCoursesMaster.find((c) => c.title === title);
