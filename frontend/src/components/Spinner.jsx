function Spinner({ size = 16, color }) {
  return (
    <span
      className="spinner"
      role="status"
      aria-label="Loading"
      style={{
        width: size,
        height: size,
        ...(color ? { borderTopColor: color } : {}),
      }}
    />
  );
}

export default Spinner;