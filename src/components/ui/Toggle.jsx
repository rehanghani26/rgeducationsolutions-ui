import { forwardRef } from 'react';
import { SwitchInput } from './FormControls.jsx';

/** Boolean callback adapter for the existing Toggle API. */
const Toggle = forwardRef(function Toggle({ checked = false, onChange, onClick, onKeyDown, ...props }, ref) {
  const handleSwitchInputClick = (event) => { event.stopPropagation(); onClick?.(event); };

  const handleSwitchInputKeyDown = (event) => {
    onKeyDown?.(event);
    if (event.key === 'Enter' && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.click();
    }
  };

  return <SwitchInput {...props} ref={ref} leading checked={checked}
    onChange={(event) => onChange?.(event.target.checked)}
    onClick={handleSwitchInputClick}
    onKeyDown={handleSwitchInputKeyDown} />;
});

export default Toggle;
