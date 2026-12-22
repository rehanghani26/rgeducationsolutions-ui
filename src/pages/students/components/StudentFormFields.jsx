import FileImage, { FileLink } from '../../../components/ui/FileImage.jsx';
import AddressPicker from '../../../components/ui/AddressPicker.jsx';
import { postalSelection } from '../../../utils/addressReference.js';
import { useState } from 'react';
import { Check, FileText, Image, Plus, RefreshCw, Trash2, Upload } from 'lucide-react';
import {
  ADMISSION_TYPE_OPTIONS, BLOOD_GROUP_STRINGS, ENROLLMENT_STATUS_OPTIONS, GENDER_STRINGS,
  GUARDIAN_RELATION_OPTIONS, HOUSE_OPTIONS, LOGIN_RESTRICTION_OPTIONS, MEDIUM_OF_INSTRUCTION_OPTIONS,
  PREVIOUS_BOARD_OPTIONS, SPECIAL_EDUCATION_NEEDS_OPTIONS, STUDENT_CATEGORY_OPTIONS, STUDENT_TYPE_OPTIONS,
} from '../../../constants/index.js';
import { sendStudentEmailOtp, uploadStudentFile, verifyStudentEmailOtp } from '../../../services/studentService.js';
import { generateStudentPassword, normalizeEmail } from '../../../utils/studentForm.js';
import { Input, SelectInput, SwitchInput, TextareaInput } from '../../../components/ui/FormControls.jsx';
import { SpinnerLoader } from '../../../components/ui/Loader.jsx';

const control = 'student-control';

export function Field({ label, name, value, onChange, error, required, options, type = 'text', wide, ...props }) {
  const settings = {
    id: name, name, label, value: value ?? '', onChange: (event) => onChange(event.target.value),
    required, errorMessage: error, errorClassName: 'student-error',
    className: wide ? 'student-field student-wide' : 'student-field', ...props,
  };
  if (['address', 'guardianAddress'].includes(name)) return <AddressPicker {...settings} onChange={undefined} onAddressChange={onChange} />;
  if (options) return <SelectInput {...settings} options={options} selectClassName={control} preserveValue emptyMessage="" />;
  if (type === 'textarea') return <TextareaInput {...settings} textareaClassName={control} rows={2} />;
  return <Input {...settings} type={type} inputClassName={control} />;
}

function Group({ title, children }) {
  return (
    <section className="student-group">
      <h3>{title}</h3>
      <div className="student-fields">{children}</div>
    </section>
  );
}

function Toggle({ label, description, name, checked, onChange }) {
  return <SwitchInput className="student-toggle student-wide" name={name} label={label} description={description}
    checked={checked} onChange={(event) => onChange(event.target.checked)} />;
}

const profileFields = [
  ['firstName', 'First name', { required: true, autoComplete: 'given-name' }],
  ['lastName', 'Last name', { autoComplete: 'family-name' }],
  ['dob', 'Date of birth', { type: 'date' }], ['gender', 'Gender', { options: GENDER_STRINGS }],
  ['bloodGroup', 'Blood group', { options: BLOOD_GROUP_STRINGS }],
  ['studentCategory', 'Student category', { options: STUDENT_CATEGORY_OPTIONS }],
  ['nationality', 'Nationality'], ['motherTongue', 'Mother tongue'],
];

const learningFields = [
  ['houseName', 'House', { options: HOUSE_OPTIONS }],
  ['studentType', 'Student type', { options: STUDENT_TYPE_OPTIONS }],
  ['mediumOfInstruction', 'Medium of instruction', { options: MEDIUM_OF_INSTRUCTION_OPTIONS }],
  ['specialEducationNeeds', 'Special education needs', { options: SPECIAL_EDUCATION_NEEDS_OPTIONS }],
  ['careerInterest', 'Career interest', { wide: true }],
];

const previousFields = [
  ['previousSchoolName', 'Previous school', { wide: true }], ['previousClass', 'Previous class'],
  ['previousBoard', 'Previous board', { options: PREVIOUS_BOARD_OPTIONS }],
  ['transferCertificateNumber', 'Transfer certificate number'],
  ['transferCertificateDate', 'Transfer certificate date', { type: 'date' }],
];

const familyFields = [
  ['fatherName', "Father’s name"], ['fatherOccupation', "Father’s occupation"],
  ['fatherOrganization', "Father’s workplace", { wide: true }], ['motherName', "Mother’s name"],
  ['motherContact', "Mother’s phone", { type: 'tel' }], ['motherOccupation', "Mother’s occupation"],
  ['guardianRelation', 'Alternate guardian relationship', { options: GUARDIAN_RELATION_OPTIONS }],
  ['guardianAddress', 'Alternate guardian address', { wide: true, type: 'textarea' }],
];

const historyFields = [['school', 'School'], ['class', 'Class'], ['year', 'Academic year'], ['percentage', 'Percentage or grade']];
const statuses = [
  { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' },
  { value: 'Passout', label: 'Passout' }, { value: 'graduated', label: 'Graduated' },
];

function RecordList({ title, singular, name, rows, fields, onChange, errors = {} }) {
  const formattedSingular2 = singular.toLowerCase();

  return (
    <Group title={title}>
      {rows.map((row, index) => {
        const formattedSingular = singular.toLowerCase();

        return ( (
        <fieldset className="student-record student-wide" key={row._id || index}>
          <legend>{singular} {index + 1}</legend>
          <div className="student-fields">
            {fields.map(([key, label, props]) => (
              <Field key={key} {...props} name={`${name}-${index}-${key}`} label={label} value={row[key]}
                error={errors[[name, index, key].join('-')]}
                onChange={(value) => onChange(rows.map((item, i) => i === index ? { ...item, [key]: value } : item))} />
            ))}
          </div>
          <button type="button" className="student-link student-remove" onClick={() => onChange(rows.filter((_, i) => i !== index))}>
            <Trash2 size={15} /> Remove {formattedSingular} {index + 1}
          </button>
        </fieldset>
      ));
      })}
      <button type="button" className="student-button student-secondary student-wide student-fit"
        onClick={() => onChange([...rows, Object.fromEntries(fields.map(([key]) => [key, '']))])}>
        <Plus size={16} /> Add {formattedSingular2}
      </button>
    </Group>
  );
}

const uploadSettings = {
  photo: { label: 'Student photo', icon: Image, accept: 'image/jpeg,image/png,image/webp', hint: 'JPG, PNG or WEBP · up to 1 MB' },
  document: { label: 'Document', icon: FileText, accept: '.pdf,application/pdf,image/jpeg,image/png,image/webp', hint: 'PDF, JPG, PNG or WEBP ? up to 1 MB' },
  aadhaar: { label: 'Aadhaar PDF', icon: FileText, accept: '.pdf,application/pdf', hint: 'PDF · up to 1 MB' },
};

function UploadField({ type, name, value, originalName, error, required, onUpload, onRemove, onBusy, locked }) {
  const [isUploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const { label, icon: Icon, accept, hint } = uploadSettings[type];
  const inputId = `student-upload-${name}`;
  const preview = value || '';

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploadError('');
    if (file.size > 1024 * 1024) {
      setUploadError('Choose a file up to 1 MB.');
      return;
    }
    const isImage = /^image\/(jpeg|jpg|png|webp)$/.test(file.type);
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const valid = type === 'photo' ? isImage : type === 'aadhaar' ? isPdf : isImage || isPdf;
    if (!valid) {
      setUploadError(type === 'photo' ? 'Choose a JPG, PNG or WEBP image.' : type === 'aadhaar' ? 'Choose a PDF file.' : 'Choose an image or PDF file.');
      return;
    }
    setUploading(true);
    onBusy(true);
    try {
      const result = await uploadStudentFile(file, type);
      if (!result?.id) throw new Error('The upload did not return a file.');
      onUpload(result);
    } catch (err) {
      setUploadError(err.message || 'Upload failed. Choose the file again to retry.');
    } finally {
      setUploading(false);
      onBusy(false);
    }
  }

  return (
    <div className="student-upload" aria-busy={isUploading}>
      <div className="student-upload-copy">
        {type === 'photo' && preview ? <FileImage src={preview} alt="" /> : <span className="student-upload-icon"><Icon size={20} /></span>}
        <div><strong>{label}{required && <span className="student-error"> *</span>}</strong><small>{value ? originalName || 'Uploaded' : hint}</small></div>
      </div>
      <div className="student-upload-actions">
        <Input className="sr-only student-file-input" id={inputId} name={name} type="file" accept={accept}
          onChange={upload} disabled={isUploading || locked} aria-invalid={Boolean(error || uploadError)}
          aria-describedby={error || uploadError ? `${inputId}-error` : undefined} />
        <label htmlFor={inputId} className="student-button student-secondary">
          {isUploading ? <SpinnerLoader size="xs" /> : <Upload size={15} />} {isUploading ? 'Uploading…' : value ? 'Replace' : 'Upload'}
        </label>
        {preview && <FileLink href={preview} target="_blank" rel="noreferrer" className="student-link">Open</FileLink>}
        {value && <button type="button" className="student-link student-remove" disabled={isUploading || locked} onClick={onRemove}>Remove</button>}
      </div>
      {(uploadError || error) && <p className="student-error" id={`${inputId}-error`} role="alert">{uploadError || error}</p>}
    </div>
  );
}

function PortalEmail({ form, patch, error, onBusy }) {
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState('');
  const email = normalizeEmail(form.email);

  async function verify(send) {
    setPending(send ? 'send' : 'verify');
    setMessage('');
    onBusy('email', true);
    try {
      if (send) {
        await sendStudentEmailOtp(email, [form.firstName, form.lastName].filter(Boolean).join(' '));
        setSentTo(email);
        setCode('');
      } else {
        const result = await verifyStudentEmailOtp({ email, otp: code });
        if (!result?.isEmailVerified) throw new Error(result?.message || 'Verification failed.');
        patch({ isEmailVerified: true });
      }
    } catch (err) {
      setMessage(err.message || 'Could not verify the email.');
    } finally {
      setPending('');
      onBusy('email', false);
    }
  }

  const handleSentToChange = (value) => {
    patch({ email: value, isEmailVerified: email === normalizeEmail(value) && form.isEmailVerified });
    if (email !== normalizeEmail(value)) {
      setSentTo('');
      setMessage('');
      setCode('');
    }
  };

  return (
    <div className="student-wide student-email">
      <Field label="Student login email" name="email" type="email" required value={form.email} error={error} disabled={Boolean(pending)}
        onChange={handleSentToChange} />
      {form.isEmailVerified ? <p className="student-verified"><Check size={16} /> Email verified</p> : (
        <div className="student-email-verification">
          <button type="button" className="student-button student-secondary student-fit"
            disabled={Boolean(pending) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)} onClick={() => verify(true)}>
            {pending === 'send' && <SpinnerLoader size="xs" />} {pending === 'send' ? 'Sending…' : sentTo === email ? 'Resend code' : 'Send verification code'}
          </button>
          {sentTo && sentTo === email && (
            <div className="student-fields student-wide">
              <Field name="emailOtp" label="Verification code" value={code} inputMode="numeric" maxLength={6}
                autoComplete="one-time-code" onChange={(value) => setCode(value.replace(/\D/g, ''))} />
              <button type="button" className="student-button student-secondary student-fit student-align-end"
                disabled={Boolean(pending) || code.length !== 6} onClick={() => verify(false)}>
                {pending === 'verify' && <SpinnerLoader size="xs" />} {pending === 'verify' ? 'Verifying…' : 'Verify code'}
              </button>
            </div>
          )}
          {message && <p className="student-error student-wide" role="alert">{message}</p>}
        </div>
      )}
    </div>
  );
}

export default function StudentFormFields({
  step, form, patch, errors, editing, classes, sections, sectionLocked = false, onClassChange, onBusy, locked,
}) {
  const [shouldShowPassword, setShowPassword] = useState(false);
  const field = (name, label, props = {}) => (
    <Field key={name} name={name} label={label} value={form[name]} error={errors[name]}
      onChange={(value) => patch({ [name]: value })} {...props} />
  );
  const fields = (definitions) => definitions.map(([name, label, props]) => field(name, label, props));
  const toggle = (name, label) => (
    <Toggle name={name} label={label} checked={form[name]} onChange={(value) => patch({ [name]: value })} />
  );

  if (step === 'profile') return (
    <>
      <Group title="Personal details">{fields(profileFields)}</Group>
      <Group title="Contact details">
        {field('contactNumber', 'Student phone', { type: 'tel' })}
        {field('alternatePhone', 'Alternate phone', { type: 'tel' })}
        <AddressPicker
          id="addressLine1"
          name="addressLine1"
          label="Address line 1"
          value={form.addressLine1 ?? ''}
          placeholder="House / Street address (search or type)"
          errorMessage={errors.addressLine1}
          errorClassName="student-error"
          className="student-field student-wide"
          onSelectAddress={(picked) => {
            const { country: _country, ...selected } = postalSelection(picked);
            patch({
              ...selected,
              address: selected.addressDetails?.label || selected.addressLine1 || '',
            });
          }}
        />
        {field('addressLine2', 'Address line 2', { wide: true, autoComplete: 'address-line2', placeholder: 'Apartment, suite, landmark (optional)', maxLength: 500 })}
        {field('city', 'City', { autoComplete: 'address-level2', maxLength: 500 })}
        {field('state', 'State', { autoComplete: 'address-level1', maxLength: 500 })}
        {field('postalCode', 'Postal code', { autoComplete: 'postal-code', maxLength: 20 })}
      </Group>
    </>
  );
  if (step === 'enrollment') return (
    <>
      <Group title="Admission details">
        <Toggle name="isLegacyStudent" label="Legacy student" description="Turn on for a student carried over from an earlier register."
          checked={form.isLegacyStudent} onChange={(value) => patch({ isLegacyStudent: value })} />
        {field('class', 'Class', { options: classes, onChange: (value) => {
          if (onClassChange) onClassChange(value);
          else patch({ class: value, section: '' });
        } })}
        {field('section', 'Section', {
          options: sections,
          disabled: !form.class || sectionLocked || !sections.length,
          placeholder: !form.class ? 'Choose a class first' : sectionLocked ? 'Section A' : 'Choose a section',
          onChange: (value) => {
            if (!sectionLocked) patch({ section: value });
          },
        })}
        {form.class && sectionLocked && (
          <p className="student-hint student-wide">
            Default <strong>Section A</strong> is selected automatically (no additional sections created for this class).
          </p>
        )}
        {field('admissionDate', 'Admission date', { type: 'date', required: !editing })}
        {field('joiningDate', 'Joining date', { type: 'date' })}
        {field('admissionType', 'Admission type', { options: ADMISSION_TYPE_OPTIONS })}
        {field('enrollmentStatus', 'Enrollment status', { options: ENROLLMENT_STATUS_OPTIONS })}
        <p className="student-hint student-wide">Academic session <strong>{form.academicYear}</strong>
          {!editing && <> · Admission and roll numbers are assigned on registration.</>}
        </p>
      </Group>
      <Group title="Learning profile">{fields(learningFields)}</Group>
      <Group title="Previous school">{fields(previousFields)}</Group>
      <RecordList title="Academic history" singular="Record" name="academicHistory" rows={form.academicHistory}
        fields={historyFields} onChange={(academicHistory) => patch({ academicHistory })} />
    </>
  );
  if (step === 'family') return (
    <>
      <Group title="Primary parent or guardian">
        {field('parentName', 'Full name', { required: true })}
        {field('parentContact', 'Phone number', { type: 'tel', required: true })}
        {field('parentEmail', 'Email address', { type: 'email', wide: true })}
      </Group>
      <Group title="Family and alternate guardian">{fields(familyFields)}</Group>
    </>
  );
  if (step === 'documents') return (
    <>
      <Group title="Identity verification">
        {field('aadhaarNumber', 'Aadhaar number', { inputMode: 'numeric', maxLength: 16, required: !editing, wide: true })}
        <UploadField type="photo" locked={locked} name="photo" originalName={form.imagesRef?.originalName} value={form.photo} error={errors.photo} required={!editing}
          onBusy={(busy) => onBusy('photo', busy)}
          onRemove={() => patch({ photo: '', imagesRef: { id: '', img: '' } })}
          onUpload={({ id, originalName }) => patch({ photo: id, imagesRef: { id, originalName } })} />
        <UploadField type="aadhaar" locked={locked} name="aadhaarDocument" originalName={form.AdharRef?.originalName} value={form.aadhaarDocument} error={errors.aadhaarDocument} required={!editing}
          onBusy={(busy) => onBusy('aadhaar', busy)}
          onRemove={() => patch({ aadhaarDocument: '', AdharRef: { id: '', pdf: '' } })}
          onUpload={({ id, originalName }) => patch({ aadhaarDocument: id, AdharRef: { id, originalName } })} />
      </Group>
      <Group title="Additional documents">
        {form.documents.map((document, index) => (
          <fieldset key={document._id || index} className="student-record student-wide">
            <Field name={`document-name-${index}`} label="Document name" value={document.name} disabled={locked}
              onChange={(name) => patch({ documents: form.documents.map((item, position) => position === index ? { ...item, name } : item) })} />
            <UploadField type="document" locked={locked} name={`document-${index}`} value={document.id || document.url} originalName={document.originalName}
              error={errors[`documents-${index}-url`]} onBusy={(busy) => onBusy(`document-${index}`, busy)}
              onUpload={({ id, originalName }) => patch({ documents: form.documents.map((item, position) => position === index ? { ...item, id, originalName, url: '', name: item.name || originalName } : item) })}
              onRemove={() => patch({ documents: form.documents.filter((_, position) => position !== index) })} />
            {!document.id && !document.url && <button type="button" disabled={locked} className="student-link student-remove"
              onClick={() => patch({ documents: form.documents.filter((_, position) => position !== index) })}>Remove document</button>}
          </fieldset>
        ))}
        <button type="button" disabled={locked} className="student-button student-secondary student-wide student-fit"
          onClick={() => patch({ documents: [...form.documents, { name: '', id: '', originalName: '', url: '' }] })}>
          <Plus size={16} /> Add document
        </button>
      </Group>
    </>
  );
  const handleButtonClick = () => {
    const password = generateStudentPassword();
    patch({ password, confirmPassword: password });
  };

  return (
    <>
      <Group title="Student login">
        <PortalEmail form={form} patch={patch} error={errors.email} onBusy={onBusy} />
        {!editing && (
          <>
            {field('password', 'Password', { type: shouldShowPassword ? 'text' : 'password', required: true, autoComplete: 'new-password' })}
            {field('confirmPassword', 'Confirm password', { type: shouldShowPassword ? 'text' : 'password', required: true, autoComplete: 'new-password' })}
            <div className="student-password-actions student-wide">
              <button type="button" className="student-link" onClick={() => setShowPassword(!shouldShowPassword)}>{shouldShowPassword ? 'Hide passwords' : 'Show passwords'}</button>
              <button type="button" className="student-link" onClick={handleButtonClick}><RefreshCw size={14} /> Generate password</button>
            </div>
          </>
        )}
      </Group>
      <Group title="Account settings">
        {field('status', 'Account status', { options: statuses })}
        {field('accountExpiryDate', 'Account expiry date', { type: 'date' })}
        {field('loginRestriction', 'Login restriction', { options: LOGIN_RESTRICTION_OPTIONS })}
        {toggle('forcePasswordChange', 'Require password change at next sign-in')}
        {toggle('twoFactorEnabled', 'Two-factor authentication')}
      </Group>
    </>
  );
}
