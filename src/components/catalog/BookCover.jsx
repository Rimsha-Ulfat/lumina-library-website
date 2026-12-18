import './BookCover.css';

/**
 * CSS-gradient book cover placeholder (no external image URLs).
 */
export function BookCover({
  title,
  author,
  category,
  gradient,
  size = 'md',
}) {
  return (
    <div
      className={`book-cover book-cover--${size}`}
      style={{
        background: gradient || 'linear-gradient(135deg, #1E3A5F 0%, #2563EB 100%)',
      }}
      aria-hidden="true"
    >
      <span className="book-cover__category">{category}</span>
      <div>
        <p className="book-cover__title">{title}</p>
        {author && <p className="book-cover__author">{author}</p>}
      </div>
    </div>
  );
}
