import PropTypes from "prop-types";

/**
 * Renders a structural miniature wireframe preview for each of the 10 distinct email layouts.
 */
function EmailLayoutThumb({ layoutId = "1", accentColor = "#ea580c" }) {
  const id = String(layoutId || "1");
  const accent = /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#ea580c";

  if (id === "2") {
    return (
      <div className="email-thumb email-thumb--letter" style={{ borderLeftColor: accent }}>
        <div className="thumb-row-between">
          <span className="thumb-bar w-2/3" style={{ background: accent }} />
          <span className="thumb-dot-circle" style={{ borderColor: accent }} />
        </div>
        <span className="thumb-rule" />
        <span className="thumb-line w-4/5" />
        <span className="thumb-line w-3/5" />
      </div>
    );
  }

  if (id === "3") {
    return (
      <div className="email-thumb email-thumb--center">
        <span className="thumb-dot-circle mx-auto" style={{ background: accent }} />
        <span className="thumb-bar mx-auto w-1/2" />
        <div className="thumb-well">
          <span className="thumb-line mx-auto w-4/5" />
          <span className="thumb-line mx-auto w-2/3" />
        </div>
      </div>
    );
  }

  if (id === "4") {
    return (
      <div className="email-thumb email-thumb--dark" style={{ borderTopColor: accent }}>
        <div className="thumb-row-between">
          <span className="thumb-logo-chip" />
          <span className="thumb-pill" style={{ background: accent }} />
        </div>
        <span className="thumb-bar w-3/4 bg-stone-200" />
        <div className="thumb-well-dark">
          <span className="thumb-line w-4/5 bg-stone-500" />
        </div>
      </div>
    );
  }

  if (id === "5") {
    return (
      <div className="email-thumb email-thumb--bulletin">
        <div className="thumb-masthead">
          <span className="thumb-line w-1/3 bg-white/80" />
          <span className="thumb-line w-1/4" style={{ background: "#fbbf24" }} />
        </div>
        <span className="thumb-double-rule" />
        <div className="thumb-quote" style={{ borderLeftColor: accent }}>
          <span className="thumb-line w-4/5" />
          <span className="thumb-line w-3/5" />
        </div>
      </div>
    );
  }

  if (id === "6") {
    return (
      <div className="email-thumb email-thumb--split">
        <div className="thumb-split-top" style={{ borderBottomColor: accent }}>
          <span className="thumb-logo-chip" />
          <span className="thumb-bar w-3/4 bg-white" />
        </div>
        <div className="thumb-split-body">
          <span className="thumb-line w-4/5" />
          <span className="thumb-line w-2/3" />
        </div>
      </div>
    );
  }

  if (id === "7") {
    return (
      <div className="email-thumb email-thumb--ticket">
        <div className="thumb-row-between">
          <span className="thumb-bar w-1/2" />
          <span className="thumb-outline-pill" style={{ borderColor: accent, color: accent }} />
        </div>
        <span className="thumb-dashed-rule" />
        <div className="thumb-slip-rows">
          <span className="thumb-line w-full" />
          <span className="thumb-line w-3/4" />
        </div>
      </div>
    );
  }

  if (id === "8") {
    return (
      <div className="email-thumb email-thumb--minimal">
        <div className="thumb-row-between">
          <span className="thumb-mini-square" />
          <span className="thumb-line w-1/4" />
        </div>
        <span className="thumb-bar w-3/5 bg-stone-800 dark:bg-stone-200" />
        <span className="thumb-line w-4/5" />
        <span className="thumb-mini-btn" />
      </div>
    );
  }

  if (id === "9") {
    return (
      <div className="email-thumb email-thumb--poster">
        <div className="thumb-poster-hero" style={{ background: accent }}>
          <span className="thumb-logo-chip rounded-full" />
          <span className="thumb-bar w-4/5 bg-white" />
        </div>
        <div className="thumb-split-body">
          <span className="thumb-line w-3/4" />
          <span className="thumb-mini-btn" style={{ background: accent }} />
        </div>
      </div>
    );
  }

  if (id === "10") {
    return (
      <div className="email-thumb email-thumb--timeline">
        <div className="thumb-row-between pb-1 border-b border-stone-200/80 dark:border-stone-700/80">
          <span className="thumb-mini-square" style={{ background: accent }} />
          <span className="thumb-line w-1/3" />
        </div>
        <div className="thumb-timeline-row">
          <div className="thumb-rail">
            <span className="thumb-node" style={{ background: accent }} />
            <span className="thumb-stem" />
          </div>
          <div className="flex-1 space-y-1">
            <span className="thumb-bar w-3/4" />
            <span className="thumb-line w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="email-thumb email-thumb--classic" style={{ borderTopColor: accent }}>
      <div className="thumb-row-between">
        <span className="thumb-mini-square" style={{ background: accent }} />
        <span className="thumb-pill" style={{ background: accent }} />
      </div>
      <span className="thumb-bar w-4/5" />
      <span className="thumb-line w-full" />
      <span className="thumb-line w-2/3" />
    </div>
  );
}

EmailLayoutThumb.propTypes = {
  layoutId: PropTypes.string,
  accentColor: PropTypes.string,
};

export default EmailLayoutThumb;
