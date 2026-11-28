import Button from "./Button";

function PopoutButton({ topText = "Come on", bottomText = "You can join us", children, ...buttonProps }) {
  return (
    <div className="popout-container">
      <div className="popout-drawer popout-drawer-top" aria-hidden="true">
        {topText}
      </div>
      <div className="popout-drawer popout-drawer-bottom" aria-hidden="true">
        {bottomText}
      </div>
      <Button {...buttonProps}>
        {children}
      </Button>
    </div>
  );
}

export default PopoutButton;