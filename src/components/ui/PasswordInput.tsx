'use client';

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function PasswordInput({ label, className = '', id, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-stone-300 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          id={id}
          {...props}
          type={visible ? 'text' : 'password'}
          className={`w-full rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 pr-11 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition ${className}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar contraseña' : 'Ver contraseña'}
          title={visible ? 'Ocultar contraseña' : 'Ver contraseña'}
          className="absolute right-2.5 p-1.5 rounded-lg text-stone-400 hover:text-amber-400 hover:bg-stone-800/80 transition"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
