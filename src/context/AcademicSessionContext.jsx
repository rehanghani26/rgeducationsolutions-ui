import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api.js';
import { CLASS_ENUM, SECTION_ENUM, SECTION_OPTIONS, formatClassLabel, formatSectionLabel } from '../constants/academicOptions.js';

const AcademicSessionContext = createContext(null);
const idOf = (session) => session?._id || session?.id || '';

export function AcademicSessionProvider({ children }) {
  const [sessionList, setSessionList] = useState({ sessions: [], loading: true, error: null });
  const [schoolClasses, setSchoolClasses] = useState({ classRange: null, classes: [], classEnum: CLASS_ENUM, sectionEnum: SECTION_ENUM, loading: true, error: null });
  const sessionRequest = useRef(0);
  const classRequest = useRef(0);
  const { sessions, loading: sessionsLoading, error: sessionsError } = sessionList;
  const active = sessions.find((session) => session.isCurrent);
  const sessionId = idOf(active);

  const refresh = useCallback(async () => {
    const request = ++sessionRequest.current;
    setSessionList((current) => current.error ? { ...current, loading: true, error: null } : current);
    try {
      const { data } = await api.get('/sessions');
      const rows = data?.data?.sessions ?? data?.sessions;
      if (data?.success === false || !Array.isArray(rows)) {
        throw new Error(data?.message || 'Academic sessions could not be loaded.');
      }
      if (request === sessionRequest.current) setSessionList({ sessions: rows, loading: false, error: null });
    } catch (error) {
      if (request === sessionRequest.current) setSessionList((current) => ({ ...current, loading: false, error }));
      throw error;
    }
  }, []);

  const refreshSchoolClasses = useCallback(async () => {
    const request = ++classRequest.current;
    try {
      const { data } = await api.get('/erp/school-class-range');
      const { classRange = null, classes = [], classEnum = CLASS_ENUM, sectionEnum = SECTION_ENUM } = data.data || {};
      if (request === classRequest.current) setSchoolClasses({ classRange, classes, classEnum, sectionEnum, loading: false, error: null });
    } catch (error) {
      if (request === classRequest.current) setSchoolClasses((current) => ({ ...current, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    refresh().catch(() => {});
    refreshSchoolClasses();
    const timer = window.setInterval(() => {
      refresh().catch(() => {});
      refreshSchoolClasses();
    }, 60_000);
    return () => {
      sessionRequest.current += 1;
      classRequest.current += 1;
      window.clearInterval(timer);
    };
  }, [refresh, refreshSchoolClasses]);

  const classOptions = useMemo(() => {
    const list = schoolClasses.classes?.length
      ? schoolClasses.classes
      : (schoolClasses.classEnum?.length ? schoolClasses.classEnum : CLASS_ENUM);
    return list.map((grade, index) => {
      const name = typeof grade === 'string' ? grade : grade.name;
      const label = (typeof grade === 'object' && grade?.label) || formatClassLabel(name);
      return {
        name,
        value: name,
        label,
        sortOrder: typeof grade === 'object' && grade?.sortOrder != null ? grade.sortOrder : index * 10,
      };
    });
  }, [schoolClasses.classes, schoolClasses.classEnum]);

  const sectionOptions = useMemo(() => {
    const list = schoolClasses.sectionEnum?.length ? schoolClasses.sectionEnum : SECTION_ENUM;
    return list.map((sec) => {
      const name = typeof sec === 'string' ? sec : sec.name;
      const label = (typeof sec === 'object' && sec?.label) || formatSectionLabel(name);
      return { name, value: name, label, letter: name.slice(-1) };
    });
  }, [schoolClasses.sectionEnum]);

  const combinedClassOptions = useMemo(() => classOptions.flatMap((grade) =>
    sectionOptions.map((section) => {
      const label = grade.label + ' - ' + section.label;
      return {
        label, value: `${grade.name}_${section.name}`, classSectionKey: label,
        className: grade.name, classLabel: grade.label, sectionName: section.name, sectionLabel: section.label,
        key: grade.name + '_' + section.name,
      };
    })
  ), [classOptions, sectionOptions]);

  return <AcademicSessionContext.Provider value={{
    sessions, sessionsLoading, sessionsError, active, selected: active, sessionId, refresh,
    classOptions, sectionOptions, combinedClassOptions, schoolClasses,
    classEnum: schoolClasses.classEnum || CLASS_ENUM,
    sectionEnum: schoolClasses.sectionEnum || SECTION_ENUM,
    refreshSchoolClasses,
    readOnly: !active,
  }}>{children}</AcademicSessionContext.Provider>;
}

export const useAcademicSession = () => useContext(AcademicSessionContext);
