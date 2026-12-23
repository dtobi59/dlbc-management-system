import React from 'react';
import logo from '../../church-logo.webp';

export default function ChurchLogo({ className = '' }) {
  return (
    <img
      className={'church-logo ' + className}
      src={logo}
      width="140"
      height="116"
      alt="Deeper Life Bible Church"
    />
  );
}
