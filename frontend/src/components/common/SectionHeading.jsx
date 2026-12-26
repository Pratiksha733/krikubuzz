import './SectionHeading.css';

export function SectionHeading({ title, subtitle, action, badge }) {
  return (
    <div className="kb-section-heading">
      <div className="kb-section-heading__left">
        <div className="kb-section-heading__title-row">
          <h2 className="kb-section-heading__title">{title}</h2>
          {badge}
        </div>
        {subtitle && <p className="kb-section-heading__subtitle">{subtitle}</p>}
      </div>
      {action && <div className="kb-section-heading__action">{action}</div>}
    </div>
  );
}
