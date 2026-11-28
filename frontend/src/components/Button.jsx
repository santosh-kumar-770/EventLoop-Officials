import Spinner from "./Spinner";

function Button({
  variant = "primary",
  loading = false,
  disabled = false,
  fullWidth = false,
  type = "button",
  onClick,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant}`}
      disabled={disabled || loading}
      onClick={onClick}
      style={fullWidth ? { width: "100%" } : undefined}
      {...props}
    >
      {loading && (
        <Spinner
          size={16}
          color={variant === "primary" ? "var(--primary-text)" : "var(--primary)"}
        />
      )}
      {children}
    </button>
  );
}

export default Button;