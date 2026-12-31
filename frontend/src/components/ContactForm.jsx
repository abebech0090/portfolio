import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, LoaderCircle } from 'lucide-react';
import { sendContactMessage } from '../services/api.js';

const initialForm = { name: '', email: '', subject: '', message: '' };

function validate(values, t) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const subject = values.subject.trim();
  const message = values.message.trim();
  if (name.length < 2 || name.length > 100) errors.name = t.contact.errors.name;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) errors.email = t.contact.errors.email;
  if (subject.length < 2 || subject.length > 150) errors.subject = t.contact.errors.subject;
  if (message.length < 10 || message.length > 5000) errors.message = t.contact.errors.message;
  return errors;
}

export default function ContactForm({ t }) {
  const [values, setValues] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');

  function updateField(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
    setErrors({ ...errors, [event.target.name]: undefined });
    if (status !== 'idle') setStatus('idle');
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = validate(values, t);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setStatus('sending');
    try {
      await sendContactMessage({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
      });
      setValues(initialForm);
      setStatus('success');
    } catch {
      setStatus('error');
    }
  }

  const fields = [
    { name: 'name', label: t.contact.name, placeholder: t.contact.namePlaceholder, type: 'text', autoComplete: 'name' },
    { name: 'email', label: t.contact.email, placeholder: t.contact.emailPlaceholder, type: 'email', autoComplete: 'email' },
    { name: 'subject', label: t.contact.subject, placeholder: t.contact.subjectPlaceholder, type: 'text' },
  ];

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      <div className="form-grid">
        {fields.map((field) => (
          <div className={`form-field${field.name === 'subject' ? ' form-field--wide' : ''}`} key={field.name}>
            <label htmlFor={`contact-${field.name}`}>{field.label}</label>
            <input id={`contact-${field.name}`} name={field.name} type={field.type} autoComplete={field.autoComplete} value={values[field.name]} onChange={updateField} placeholder={field.placeholder} aria-invalid={Boolean(errors[field.name])} aria-describedby={errors[field.name] ? `${field.name}-error` : undefined} required />
            {errors[field.name] && <span className="field-error" id={`${field.name}-error`}>{errors[field.name]}</span>}
          </div>
        ))}
        <div className="form-field form-field--wide">
          <label htmlFor="contact-message">{t.contact.message}</label>
          <textarea id="contact-message" name="message" rows="5" value={values.message} onChange={updateField} placeholder={t.contact.messagePlaceholder} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'message-error' : undefined} required />
          {errors.message && <span className="field-error" id="message-error">{errors.message}</span>}
        </div>
      </div>
      <button className="button button-primary form-submit" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? <><LoaderCircle className="spinner" size={17} />{t.contact.sending}</> : <>{t.contact.send}<ArrowUpRight size={17} /></>}
      </button>
      {status === 'success' && <p className="form-status form-status--success" role="status"><CheckCircle2 size={17} />{t.contact.success}</p>}
      {status === 'error' && <p className="form-status form-status--error" role="alert">{t.contact.failure}</p>}
    </form>
  );
}
