import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge, Card } from '../components/ui';
import './PlaceholderPage.css';

/**
 * Shared scaffold view for planned routes until full page features are built in later steps.
 */
export function PlaceholderPage({
  title,
  route,
  description,
  plannedFeatures = [],
  nextLinks = [],
  children = null,
}) {
  return (
    <div className="placeholder-page">
      <div className="placeholder-page__header">
        <div>
          <h1 className="placeholder-page__title">{title}</h1>
          <p className="placeholder-page__subtitle">{description}</p>
        </div>
        <Badge variant="info" label={`Planned Route: ${route}`} />
      </div>

      <Card>
        <Card.Header
          title="Page Scaffold Ready"
          subtitle="Full interactive functionality for this page will be implemented in the next step."
        />
        <Card.Body>
          {plannedFeatures.length > 0 && (
            <ul>
              {plannedFeatures.map((item) => (
                <li key={item} style={{ marginLeft: '20px', marginBottom: '8px' }}>
                  {item}
                </li>
              ))}
            </ul>
          )}

          {nextLinks.length > 0 && (
            <div style={{ marginTop: '24px' }}>
              <p style={{ fontWeight: 600, marginBottom: '12px' }}>Connected Pages:</p>
              <ul className="placeholder-page__links">
                {nextLinks.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className={`placeholder-page__link-btn ${
                        link.accent ? 'placeholder-page__link-btn--accent' : ''
                      }`.trim()}
                    >
                      <span>{link.label}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card.Body>
      </Card>

      {children}
    </div>
  );
}
