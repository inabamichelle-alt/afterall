import { ChevronDown, Search, X } from "lucide-react"
import { useId, type ComponentProps, type ReactNode, type Ref } from "react"
import { IconButton } from "./controls"

type Shared = { label: string; problem?: string | null; hint?: string }

function Field({ id, label, problem, hint, children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {children}
      {/* Always there, so a new problem is read aloud. */}
      <p id={`${id}-problem`} className="field-problem" role="alert">
        {problem}
      </p>
    </div>
  )
}

const describedBy = (id: string, { problem, hint }: Pick<Shared, "problem" | "hint">) =>
  [hint && `${id}-hint`, problem && `${id}-problem`].filter(Boolean).join(" ") || undefined

type InputProps = Shared & Omit<ComponentProps<"input">, "id"> & { ref?: Ref<HTMLInputElement> }

export function TextField({ label, problem, hint, ...props }: InputProps) {
  const id = useId()
  return (
    <Field id={id} label={label} problem={problem ?? null} {...(hint ? { hint } : {})}>
      <input
        id={id}
        type="text"
        autoComplete="off"
        aria-invalid={problem ? true : undefined}
        aria-describedby={describedBy(id, { problem: problem ?? null, ...(hint ? { hint } : {}) })}
        data-empty={props.value === "" || undefined}
        {...props}
      />
    </Field>
  )
}

/** Text, not a number field: it keeps what was typed, and accepts 24.50 and 24,50. */
export const AmountField = (props: InputProps) => <TextField inputMode="decimal" className="amount-input" {...props} />

type SelectProps = Shared &
  Omit<ComponentProps<"select">, "id"> & { options: { value: string; label: string }[]; ref?: Ref<HTMLSelectElement> }

export function SelectField({ label, problem, hint, options, ...props }: SelectProps) {
  const id = useId()
  return (
    <Field id={id} label={label} problem={problem ?? null} {...(hint ? { hint } : {})}>
      <div className="select-box">
        <select
          id={id}
          aria-invalid={problem ? true : undefined}
          aria-describedby={describedBy(id, { problem: problem ?? null, ...(hint ? { hint } : {}) })}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="icon" aria-hidden="true" />
      </div>
    </Field>
  )
}

export function SearchField({
  label,
  value,
  onSearch,
  placeholder,
  disabled = false,
}: {
  label: string
  value: string
  onSearch: (value: string) => void
  placeholder?: string
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="field search" role="search">
      <label htmlFor={id}>{label}</label>
      <div className="search-box">
        <Search className="icon" aria-hidden="true" />
        <input
          id={id}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          onChange={(event) => onSearch(event.target.value)}
        />
        {value && (
          <IconButton
            icon={X}
            label="Clear search"
            onClick={() => {
              onSearch("")
              document.getElementById(id)?.focus()
            }}
          />
        )}
      </div>
    </div>
  )
}

/** On or off, saved at once. */
export function Switch({
  label,
  hint,
  checked,
  onChange,
  disabled = false,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="switch">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.checked)}
      />
      {hint && <p id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}
