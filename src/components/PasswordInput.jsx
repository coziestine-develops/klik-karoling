import { useState } from 'react';

/**
 * Password input with a show/hide toggle. The icon is fa-eye by default (password hidden).
 * It switches to fa-eye-slash only while the password is visible, so the icon always
 * shows the action the button will take.
 */
export default function PasswordInput({ className = 'field py-3 lg:py-2.5', ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input {...inputProps} type={visible ? 'text' : 'password'} className={`${className} pr-12`} />
      <button
        type="button"
        onClick={() => setVisible((shown) => !shown)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-forest/70 transition hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
      >
        <i className={`fa-solid ${visible ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
      </button>
    </div>
  );
}
