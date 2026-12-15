import { ui } from '@/lib/adminUi';

interface SequenceFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

// v10: the "Sequence No" input shared by every master that has one (Banner,
// Category, Occasion, Product, Testimonial, Shop by Notes, FAQ). Lower numbers
// are listed first. Left blank on a NEW record it goes to the end of the list
// (the API assigns max + 1); left blank on an EDIT it keeps its current number.
export default function SequenceField({ id, value, onChange }: SequenceFieldProps) {
  return (
    <div className={ui.field}>
      <label className={ui.label} htmlFor={id}>Sequence No</label>
      <input
        id={id}
        type="number"
        min="0"
        step="1"
        className={ui.input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Blank = add at the end · lower numbers show first"
      />
    </div>
  );
}
