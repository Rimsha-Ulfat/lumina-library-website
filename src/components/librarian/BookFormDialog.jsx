import { useEffect, useState } from 'react';
import { AlertCircle, BookPlus, Pencil } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';
import { useToast } from '../../context/ToastContext';
import { Button, Dialog, Input } from '../../components/ui';
import { CATEGORIES, LANGUAGES } from '../../utils/catalog';

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: c }));
const LANGUAGE_OPTIONS = LANGUAGES.map((l) => ({ value: l, label: l }));

function isValidIsbn(raw) {
  const cleaned = String(raw || '').replace(/[\s-]/g, '');
  return /^(?:\d{9}[\dX]|\d{13})$/i.test(cleaned);
}

function getInitialValues(book) {
  if (!book) {
    return {
      title: '',
      author: '',
      category: CATEGORIES[0],
      language: 'English',
      isbn: '',
      year: String(new Date().getFullYear()),
      description: '',
      shelfLocation: '',
      totalCopies: '1',
    };
  }
  return {
    title: book.title || '',
    author: book.author || '',
    category: book.category || CATEGORIES[0],
    language: book.language || 'English',
    isbn: book.isbn || '',
    year: String(book.year || ''),
    description: book.description || '',
    shelfLocation: book.shelfLocation || '',
    totalCopies: String(book.totalCopies ?? 1),
  };
}

export function BookFormDialog({ open, book = null, onClose }) {
  const { books, addBook, updateBook } = useLibrary();
  const { showToast } = useToast();

  const isEdit = Boolean(book);
  const [values, setValues] = useState(() => getInitialValues(book));
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(getInitialValues(book));
      setTouched({});
      setErrors({});
      setFormError('');
    }
  }, [open, book]);

  const validateField = (name, val) => {
    const str = String(val ?? '').trim();
    switch (name) {
      case 'title':
        return str ? '' : 'Enter the book title.';
      case 'author':
        return str ? '' : 'Enter the author name(s).';
      case 'category':
        return str ? '' : 'Select a category.';
      case 'language':
        return str ? '' : 'Select a language.';
      case 'isbn': {
        if (!str) return 'Enter the book ISBN (10 or 13 digits).';
        if (!isValidIsbn(str)) {
          return 'Enter a valid 10- or 13-digit ISBN (for example, 978-0-262-03384-8).';
        }
        const normalized = str.replace(/[\s-]/g, '').toLowerCase();
        const duplicate = books.some(
          (b) =>
            (!isEdit || String(b.id) !== String(book.id)) &&
            String(b.isbn || '').replace(/[\s-]/g, '').toLowerCase() === normalized
        );
        if (duplicate) {
          return 'This ISBN is already registered to another book in the catalog.';
        }
        return '';
      }
      case 'year': {
        if (!str) return 'Enter the publication year.';
        const yr = Number(str);
        if (!Number.isInteger(yr) || yr < 1800 || yr > new Date().getFullYear() + 1) {
          return `Enter a valid 4-digit year between 1800 and ${new Date().getFullYear() + 1}.`;
        }
        return '';
      }
      case 'shelfLocation':
        return str ? '' : 'Enter a shelf location (for example, CS-A2).';
      case 'totalCopies': {
        if (!str) return 'Enter the total number of copies.';
        const num = Number(str);
        if (!Number.isInteger(num) || num <= 0) {
          return 'Total copies must be a positive whole number (1 or more).';
        }
        if (isEdit) {
          const issuedCount = Math.max(0, book.totalCopies - book.availableCopies);
          if (num < issuedCount) {
            return `Total copies cannot be less than ${issuedCount} because ${issuedCount} ${
              issuedCount === 1 ? 'copy is' : 'copies are'
            } currently issued.`;
          }
        }
        return '';
      }
      case 'description':
        return str ? '' : 'Enter a brief 1–2 sentence description of the book.';
      default:
        return '';
    }
  };

  const handleChange = (name) => (e) => {
    const nextVal = e.target.value;
    setValues((prev) => ({ ...prev, [name]: nextVal }));
    setFormError('');
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, nextVal) }));
    }
  };

  const handleBlur = (name) => () => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, values[name]) }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const fields = [
      'title',
      'author',
      'category',
      'language',
      'isbn',
      'year',
      'shelfLocation',
      'totalCopies',
      'description',
    ];
    const nextTouched = {};
    const nextErrors = {};
    let hasError = false;

    for (const f of fields) {
      nextTouched[f] = true;
      const msg = validateField(f, values[f]);
      nextErrors[f] = msg;
      if (msg) hasError = true;
    }

    setTouched(nextTouched);
    setErrors(nextErrors);
    if (hasError) return;

    setIsSaving(true);
    try {
      const result = isEdit
        ? await updateBook({ id: book.id, ...values })
        : await addBook(values);

      if (!result.ok) {
        if (result.field) {
          setErrors((prev) => ({ ...prev, [result.field]: result.error }));
        } else {
          setFormError(result.error);
        }
        return;
      }

      showToast({
        variant: 'success',
        title: isEdit ? 'Book updated' : 'Book added',
        message: isEdit
          ? `"${result.book.title}" has been updated in the catalog.`
          : `"${result.book.title}" was added to the catalog.`,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !isSaving && onClose()}
      title={isEdit ? 'Edit Book' : 'Add New Book'}
      description={
        isEdit
          ? 'Update the book details or total copy count below.'
          : 'Enter the book details below to add it to Lumina Library.'
      }
      icon={
        isEdit ? (
          <Pencil size={20} color="var(--color-primary)" />
        ) : (
          <BookPlus size={20} color="var(--color-primary)" />
        )
      }
      footer={
        <>
          <Button variant="secondary" disabled={isSaving} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="librarian-book-form"
            variant="accent"
            loading={isSaving}
          >
            {isSaving
              ? 'Saving...'
              : isEdit
              ? 'Save Changes'
              : 'Add Book'}
          </Button>
        </>
      }
    >
      {formError && (
        <div className="lib-alert" role="alert" style={{ marginBottom: '12px' }}>
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{formError}</span>
        </div>
      )}

      <form id="librarian-book-form" className="book-form" onSubmit={handleSubmit} noValidate>
        <Input
          id="book-form-title"
          label="Title"
          required
          value={values.title}
          onChange={handleChange('title')}
          onBlur={handleBlur('title')}
          error={errors.title}
        />

        <Input
          id="book-form-author"
          label="Author(s)"
          required
          value={values.author}
          onChange={handleChange('author')}
          onBlur={handleBlur('author')}
          error={errors.author}
        />

        <div className="book-form__two-col">
          <Input
            id="book-form-category"
            label="Category"
            as="select"
            required
            options={CATEGORY_OPTIONS}
            value={values.category}
            onChange={handleChange('category')}
            onBlur={handleBlur('category')}
            error={errors.category}
          />
          <Input
            id="book-form-language"
            label="Language"
            as="select"
            required
            options={LANGUAGE_OPTIONS}
            value={values.language}
            onChange={handleChange('language')}
            onBlur={handleBlur('language')}
            error={errors.language}
          />
        </div>

        <div className="book-form__two-col">
          <Input
            id="book-form-isbn"
            label="ISBN"
            required
            placeholder="978-0-262-03384-8"
            value={values.isbn}
            onChange={handleChange('isbn')}
            onBlur={handleBlur('isbn')}
            error={errors.isbn}
          />
          <Input
            id="book-form-year"
            label="Publication Year"
            type="number"
            required
            value={values.year}
            onChange={handleChange('year')}
            onBlur={handleBlur('year')}
            error={errors.year}
          />
        </div>

        <div className="book-form__two-col">
          <Input
            id="book-form-shelf"
            label="Shelf Location"
            required
            placeholder="e.g., CS-A2"
            value={values.shelfLocation}
            onChange={handleChange('shelfLocation')}
            onBlur={handleBlur('shelfLocation')}
            error={errors.shelfLocation}
          />
          <Input
            id="book-form-copies"
            label="Total Copies"
            type="number"
            min="1"
            required
            value={values.totalCopies}
            onChange={handleChange('totalCopies')}
            onBlur={handleBlur('totalCopies')}
            error={errors.totalCopies}
          />
        </div>

        <Input
          id="book-form-description"
          label="Description"
          as="textarea"
          required
          placeholder="Write a concise 2-sentence description..."
          value={values.description}
          onChange={handleChange('description')}
          onBlur={handleBlur('description')}
          error={errors.description}
        />
      </form>
    </Dialog>
  );
}
