import { IconArrowRight } from "./Icons";

function NavButton({ direction = "right", children, ...buttonProps }) {
  return (
    <button
      type="button"
      className={`nav-btn nav-btn--${direction}`}
      {...buttonProps}
    >
      <span className="nav-btn-block" aria-hidden="true">
        <IconArrowRight size={16} />
      </span>
      <span className="nav-btn-label">{children}</span>
    </button>
  );
}

export default NavButton;