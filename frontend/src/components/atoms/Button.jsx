import React from 'react'

const Button = (
    onChange,
    children,
    value,
    className
) => {
  return (
    <button
        onChange={onChange}
        className={className}
        value={value}
    >children</button>
  );
}

export default Button;
