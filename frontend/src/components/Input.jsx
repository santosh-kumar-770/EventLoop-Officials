function Input({
  label,
  id,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
  onKeyDown,
  autoFocus,
  disabled = false,
}) {
  return (
    <div style={{ marginBottom: "16px" }}>
      {label && (
        <label
          htmlFor={id}
          style={{
            fontSize: "13px",
            fontWeight: 500,
            color: "var(--muted)",
            display: "block",
            marginBottom: "6px",
          }}
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className="input"
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
      />
      {error && (
        <p style={{ fontSize: "13px", color: "var(--error)", marginTop: "6px" }}>
          {error}
        </p>
      )}
    </div>
  );
}

export default Input;