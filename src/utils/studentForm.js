import { getFileId } from '../services/fileService.js';
import { addressValue, formatAddressLine, formatStoredAddress } from "./addressReference.js";
import { normalizeClassEnum, normalizeSectionEnum } from "../constants/academicOptions.js";
import { dateOnly } from './formatters.js';

export const currentAcademicYear = (now = new Date()) => {
  const start = now.getFullYear() - Number(now.getMonth() < 3);
  return `${start}-${String(start + 1).slice(-2)}`;
};

const today = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0')).join('-');
};

export function generateStudentPassword() {
  const random = crypto.getRandomValues(new Uint8Array(8));
  return `Std@${Array.from(random, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

export function emptyStudentForm() {
  return {
    firstName: '', lastName: '', gender: 'Male', dob: '', bloodGroup: '',
    nationality: 'Indian', motherTongue: 'Hindi', studentCategory: 'General',
    contactNumber: '', alternatePhone: '', address: '',
    addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', addressDetails: null,
    class: '', section: '',
    academicYear: currentAcademicYear(), sessionId: null, isLegacyStudent: false,
    admissionDate: today(), joiningDate: today(), admissionType: 'New Admission',
    enrollmentStatus: 'Enrolled', houseName: '', studentType: 'Day Scholar',
    mediumOfInstruction: 'English', specialEducationNeeds: 'None', careerInterest: '',
    previousSchoolName: '', previousClass: '', previousBoard: '',
    transferCertificateNumber: '', transferCertificateDate: '', academicHistory: [],
    parentName: '', parentContact: '', parentEmail: '', fatherName: '',
    fatherOccupation: '', fatherOrganization: '', motherName: '', motherContact: '',
    motherOccupation: '', guardianRelation: '', guardianAddress: '',
    aadhaarNumber: '', photo: '', imagesRef: { id: '', img: '' },
    aadhaarDocument: '', AdharRef: { id: '', pdf: '' }, documents: [],
    email: '', isEmailVerified: false, password: '', confirmPassword: '',
    status: 'active', accountExpiryDate: '', loginRestriction: 'none',
    forcePasswordChange: true, twoFactorEnabled: false,
  };
}

export const normalizeEmail = (value) => (value || '').trim().toLowerCase();
export const realParentEmail = (value) => {
  const email = normalizeEmail(value);
  return email && !email.endsWith('@parent.school.local') ? email : '';
};
export const isLegacyStudent = (value) => value === true || value === 'true';

export function studentAddressFields(source) {
  const raw = typeof source === 'string' ? source : addressValue(source);
  const details = typeof raw === 'object' && raw
    ? raw
    : (source?.addressDetails && typeof source.addressDetails === 'object' ? source.addressDetails : null);
  const fallbackLabel = formatStoredAddress(raw || source?.address);
  const hasParts = Boolean(
    details && (details.addressLine1 || details.addressLine2 || details.city || details.state || details.postalCode)
  );
  const addressLine1 = source?.addressLine1 ?? (hasParts ? (details.addressLine1 || '') : fallbackLabel);
  const addressLine2 = source?.addressLine2 ?? details?.addressLine2 ?? '';
  const city = source?.city ?? details?.city ?? '';
  const state = source?.state ?? details?.state ?? '';
  const postalCode = source?.postalCode ?? details?.postalCode ?? '';
  return {
    address: fallbackLabel || formatAddressLine(addressLine1, addressLine2, city, state, postalCode),
    addressDetails: details || null,
    addressLine1,
    addressLine2,
    city,
    state,
    postalCode,
  };
}

const recordId = (value) => value?._id || value?.id || (typeof value === 'object' ? '' : value) || '';
const pickFields = (fields, source) => Object.fromEntries(
  Object.keys(fields).filter((key) => source[key] != null).map((key) => [key, source[key]])
);

export function studentToForm(student) {
  const defaults = emptyStudentForm();
  const [firstName = '', ...lastNames] = (student.name || '').trim().split(/\s+/);
  const account = student.userDetails || student.user || {};
  const parent = student.parentDetails || student.parentId || {};
  const rawClassName = student.class || student.className || '';
  const rawSectionName = student.section || student.sectionName || '';
  const resolvedClassName = rawClassName === 'N/A' ? '' : (normalizeClassEnum(rawClassName) || rawClassName);
  const resolvedSectionName = rawSectionName === 'N/A' ? '' : (normalizeSectionEnum(rawSectionName) || rawSectionName);
  const photo = getFileId(student.imagesRef) || getFileId(student.photo) || student.photo || student.imagesRef?.img || student.avatar || student.image || '';
  const aadhaarDocument = getFileId(student.AdharRef) || getFileId(student.aadhaarDocument) || student.aadhaarDocument || student.AdharRef?.pdf || student.aadhaarPdf || student.adharPdf || '';
  const status = String(student.status || '').toLowerCase().replace(/\s/g, '');
  const gender = String(student.gender || '').toLowerCase();

  return {
    ...defaults,
    ...pickFields(defaults, student),
    firstName: student.firstName || firstName,
    lastName: student.lastName ?? lastNames.join(' '),
    gender: { female: 'Female', other: 'Other' }[gender] || 'Male',
    bloodGroup: String(student.bloodGroup || '').trim().toUpperCase(),
    ...studentAddressFields(student),
    guardianAddress: addressValue(student, 'guardianAddress'),
    class: resolvedClassName,
    section: resolvedSectionName,
    sessionId: recordId(student.sessionId) || null,
    admissionDate: dateOnly(student.admissionDate || student.joiningDate),
    joiningDate: dateOnly(student.joiningDate || student.admissionDate),
    dob: dateOnly(student.dob || student.dateOfBirth),
    transferCertificateDate: dateOnly(student.transferCertificateDate),
    accountExpiryDate: dateOnly(student.accountExpiryDate || account.accountExpiryDate),
    isLegacyStudent: isLegacyStudent(student.isLegacyStudent),
    parentName: student.parentName || parent.name || student.guardianName || student.fatherName || '',
    parentContact: student.parentContact || parent.phone || student.guardianPhone || student.emergencyContact || student.contactNumber || '',
    parentEmail: realParentEmail(student.parentEmail) || realParentEmail(parent.email) || realParentEmail(student.guardianEmail),
    contactNumber: student.contactNumber || student.phone || student.mobileNumber || '',
    alternatePhone: student.alternatePhone || student.altPhone || '',
    aadhaarNumber: String(student.aadhaarNumber || student.aadharNumber || student.aadhaarNo || student.aadharNo || ''),
    photo,
    imagesRef: { id: getFileId(photo) || student.imagesRef?.id || student.photoId || '', originalName: student.imagesRef?.originalName || '', ...(getFileId(photo) ? {} : { img: photo }) },
    aadhaarDocument,
    AdharRef: { id: getFileId(aadhaarDocument) || student.AdharRef?.id || student.aadhaarDocId || '', originalName: student.AdharRef?.originalName || '', ...(getFileId(aadhaarDocument) ? {} : { pdf: aadhaarDocument }) },
    email: student.email || account.email || '',
    isEmailVerified: Boolean(student.isEmailVerified ?? account.isEmailVerified),
    forcePasswordChange: Boolean(student.forcePasswordChange ?? account.forcePasswordChange),
    twoFactorEnabled: Boolean(student.twoFactorEnabled ?? account.twoFactorEnabled),
    loginRestriction: student.loginRestriction || account.loginRestriction || 'none',
    status: { inactive: 'inactive', passout: 'Passout', graduated: 'graduated' }[status] || 'active',
    password: '', confirmPassword: '',
  };
}

export function studentFormPayload(form, editing = false) {
  const payload = pickFields(emptyStudentForm(), form);
  for (const key of Object.keys(payload)) {
    if (typeof payload[key] === 'string' && !['password', 'confirmPassword'].includes(key)) {
      payload[key] = payload[key].trim();
    }
  }
  payload.email = normalizeEmail(form.email);
  payload.parentEmail = normalizeEmail(form.parentEmail);
  const addressParts = {
    addressLine1: payload.addressLine1 || '',
    addressLine2: payload.addressLine2 || '',
    city: payload.city || '',
    state: payload.state || '',
    postalCode: payload.postalCode || '',
  };
  if (Object.values(addressParts).some(Boolean)) {
    const existing = form.addressDetails && typeof form.addressDetails === 'object' ? form.addressDetails : null;
    const sameParts = existing && ['addressLine1', 'addressLine2', 'city', 'state', 'postalCode']
      .every((key) => String(existing[key] || '').trim() === addressParts[key]);
    const label = (sameParts && existing.label) || formatAddressLine(
      addressParts.addressLine1, addressParts.addressLine2, addressParts.city, addressParts.state, addressParts.postalCode
    );
    payload.address = label;
    payload.addressDetails = {
      ...addressParts,
      country: sameParts ? (existing.country || '') : '',
      label,
      location: sameParts ? (existing.location || null) : null,
    };
  } else {
    payload.address = '';
    payload.addressDetails = null;
  }
  delete payload.addressLine1;
  delete payload.addressLine2;
  delete payload.city;
  delete payload.state;
  delete payload.postalCode;
  payload.name = [payload.firstName, payload.lastName].filter(Boolean).join(' ');
  payload.isLegacyStudent = isLegacyStudent(form.isLegacyStudent);
  for (const key of ['dob', 'admissionDate', 'joiningDate', 'transferCertificateDate', 'accountExpiryDate']) {
    payload[key] = payload[key] || null;
  }
  payload.documents = form.documents.filter(({ name, id, url }) => name?.trim() || id || url?.trim());
  payload.academicHistory = form.academicHistory.filter((row) => ['school', 'class', 'year', 'percentage'].some((field) => row[field]?.trim()));
  if (editing) {
    delete payload.password;
    delete payload.confirmPassword;
  }
  return payload;
}

export function validateStudentStep(step, form, editing) {
  const missing = (name) => !String(form[name] ?? '').trim();
  const errors = {};
  const require = (name, label) => { if (missing(name)) errors[name] = `${label} is required.`; };
  const email = (name, label) => {
    if (!missing(name) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form[name].trim())) errors[name] = `Enter a valid ${label}.`;
  };
  const phone = (name, label) => {
    const raw = String(form[name] ?? '').trim();
    if (!raw) return;
    const digits = raw.replace(/\D/g, '');
    if (!/^[+\d\s\-()]+$/.test(raw) || digits.length < 10 || digits.length > 15) {
      errors[name] = `Enter a valid ${label} (10–15 digits).`;
    }
  };

  if (step === 'profile') {
    require('firstName', 'First name');
    if (form.dob && form.dob > today()) errors.dob = 'Date of birth must be today or earlier.';
    phone('contactNumber', 'phone number');
    phone('alternatePhone', 'alternate phone number');
  }
  if (step === 'enrollment' && !editing) {
    require('class', 'Class');
    require('section', 'Section');
    require('admissionDate', 'Admission date');
  }
  if (step === 'family') {
    require('parentName', 'Parent or guardian name');
    require('parentContact', 'Parent or guardian phone');
    phone('parentContact', 'phone number');
    phone('motherContact', "mother's phone number");
    email('parentEmail', 'guardian email address');
  }
  if (step === 'documents') {
    if (!editing) {
      require('aadhaarNumber', 'Aadhaar number');
      require('photo', 'Student photo');
      require('aadhaarDocument', 'Aadhaar PDF');
    }
    form.documents.forEach(({ name, id, url }, index) => {
      if ((name?.trim() || id || url?.trim()) && !studentDocumentUrl(id || url)) {
        errors['documents-' + index + '-url'] = 'Upload a document.';
      }
    });
    if (!editing && !missing('aadhaarNumber') && !/^\d{12}$/.test(form.aadhaarNumber.replace(/[\s-]/g, ''))) {
      errors.aadhaarNumber = 'Enter the 12-digit Aadhaar number.';
    }
  }
  if (step === 'portal') {
    require('email', 'Student email');
    email('email', 'student email address');
    if (!editing) {
      if (form.password.trim().length < 6) errors.password = 'Use at least 6 characters.';
      if (!form.confirmPassword || form.password !== form.confirmPassword) {
        errors.confirmPassword = 'Enter the same password again.';
      }
    }
  }
  return errors;
}

export function studentDocumentUrl(value) {
  if (getFileId(value)) return getFileId(value);
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

const draftKey = 'student_registration_draft';
const draftForm = ({ password, confirmPassword, ...form }) => form;

export function getStudentDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey));
    if (!draft?.form || typeof draft.form !== 'object') return null;
    const step = Number.isInteger(draft.step) && draft.step >= 0 && draft.step <= 5 ? draft.step : 0;
    return { ...draft, step, form: draftForm(draft.form) };
  } catch {
    return null;
  }
}

export function saveStudentDraft(form, step) {
  const draft = {
    form: draftForm(form),
    step,
    savedAt: new Date().toISOString(),
    studentName: [form.firstName, form.lastName].filter(Boolean).join(' ').trim() || 'Untitled student',
  };
  try {
    localStorage.setItem(draftKey, JSON.stringify(draft));
    return draft;
  } catch {
    return null;
  }
}

export function clearStudentDraft() {
  try {
    localStorage.removeItem(draftKey);
  } catch {
    // Storage can be disabled by the browser.
  }
}
