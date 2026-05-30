import React from 'react';

const SIZES = {
  xs: 'avatar-sm', sm: 'avatar-sm', md: 'avatar-md',
  lg: 'avatar-lg', xl: 'avatar-xl', '2xl': 'avatar-2xl'
};

export default function Avatar({ user, size = 'md', className = '', style = {} }) {
  const sizeClass = SIZES[size] || 'avatar-md';
  const displayName = user?.displayName || user?.name || '?';
  const initials = displayName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  if (user?.photoURL) {
    return (
      <img
        src={user.photoURL}
        alt={displayName}
        className={`avatar ${sizeClass} ${className}`}
        style={style}
      />
    );
  }

  return (
    <div className={`avatar ${sizeClass} ${className}`} style={style}>
      {initials}
    </div>
  );
}
