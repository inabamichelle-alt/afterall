import {
  Baby, Bike, Book, Briefcase, Car, Check, ChevronDown, Coffee, Dumbbell, Gamepad, Gift, GraduationCap, HeartHandshake,
  HeartPulse, House, Music, PawPrint, Plane, Plus, Scissors, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Sprout, Tag,
  Ticket, Utensils, Wrench, type LucideIcon,
} from "lucide-react"
import { useId, useState, type FormEvent } from "react"
import { createPortal } from "react-dom"
import { messages } from "../content/messages"
import { categoryOf } from "../logic/budget"
import { findSameName } from "../logic/categories"
import type { AppData, Category } from "../logic/types"
import { Button } from "./controls"
import { TextField } from "./fields"
import { ErrorNotice } from "./notices"
import { Sheet } from "./sheets"

const icons: Record<string, LucideIcon> = {
  "shopping-basket": ShoppingBasket,
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  ticket: Ticket,
  house: House,
  "heart-pulse": HeartPulse,
  "heart-handshake": HeartHandshake,
  "graduation-cap": GraduationCap,
  "paw-print": PawPrint,
  baby: Baby,
  bike: Bike,
  book: Book,
  briefcase: Briefcase,
  coffee: Coffee,
  dumbbell: Dumbbell,
  gamepad: Gamepad,
  gift: Gift,
  music: Music,
  plane: Plane,
  scissors: Scissors,
  shirt: Shirt,
  smartphone: Smartphone,
  sprout: Sprout,
  wrench: Wrench,
}

export function CategoryChip({
  category,
  group,
  checked,
  onChoose,
  disabled = false,
}: {
  category: Category
  group: string
  checked: boolean
  onChoose: () => void
  disabled?: boolean
}) {
  const Icon = icons[category.icon] ?? Tag
  return (
    <label className="chip">
      <input type="radio" name={group} checked={checked} disabled={disabled} onChange={onChoose} />
      <Icon className="icon" aria-hidden="true" />
      <span className="chip-name">{category.name}</span>
      <Check className="icon chip-check" aria-hidden="true" />
    </label>
  )
}

const OTHERS = 3

/** The categories used most often, first. */
function byUse(data: AppData): Category[] {
  const uses = (id: string) => data.expenses.filter((e) => categoryOf(e) === id).length
  return [...data.categories].sort((a, b) => uses(b.id) - uses(a.id))
}

export function CategoryPicker({
  data,
  first,
  chosen,
  reason,
  titled = true,
  onChoose,
  onCreate,
}: {
  data: AppData
  /** The suggested or current category, always shown first. */
  first: string | null
  chosen: string | null
  reason?: string | null
  /** False when the sheet's own title already says it. */
  titled?: boolean
  onChoose: (categoryId: string) => void
  /** Saves a new category. Null when that failed. */
  onCreate: (name: string) => string | null
}) {
  const id = useId()
  const [all, setAll] = useState(false)
  // A category made here stays in sight, also after choosing another one.
  const [made, setMade] = useState<string[]>([])
  const inFront = (c: Category) => c.id === first || made.includes(c.id)
  const start = data.categories.filter(inFront)
  const others = byUse(data).filter((c) => !inFront(c))
  const visible = [...start, ...(all ? others : others.slice(0, OTHERS))]
  return (
    <fieldset className="categories" aria-describedby={reason ? `${id}-reason` : undefined}>
      <legend className={titled ? undefined : "spoken"}>Category</legend>
      {reason && (
        <p id={`${id}-reason`} className="reason">
          {reason}
        </p>
      )}
      <div className="chips">
        {visible.map((category) => (
          <CategoryChip
            key={category.id}
            category={category}
            group={`${id}-category`}
            checked={chosen === category.id}
            onChoose={() => onChoose(category.id)}
          />
        ))}
      </div>
      <div className="picker-more">
        {!all && others.length > OTHERS && (
          <Button look="text" onClick={() => setAll(true)}>
            All categories
            <ChevronDown className="icon" aria-hidden="true" />
          </Button>
        )}
        <CreateCategory
          data={data}
          onCreate={onCreate}
          onChoose={(category) => {
            if (!visible.some((c) => c.id === category)) setMade([...made, category])
            onChoose(category)
          }}
        />
      </div>
    </fieldset>
  )
}

/** The button, and the small sheet it opens over the one that is open (UC-12). */
export function CreateCategory({
  data,
  onCreate,
  onChoose,
  about,
}: {
  data: AppData
  onCreate: (name: string) => string | null
  /** The new category, or the one that already had the name. */
  onChoose: (categoryId: string) => void
  /** For screen readers, when there are several of these buttons. */
  about?: string
}) {
  const [open, setOpen] = useState(false)
  // Kept when the sheet is closed, so what was typed is never lost.
  const [name, setName] = useState("")
  const [problem, setProblem] = useState<"empty" | "saving" | null>(null)
  const same = name.trim() ? findSameName(data.categories, name) : undefined
  const [left, setLeft] = useState(false)

  const close = () => {
    setOpen(false)
    setProblem(null)
  }
  const done = (id: string) => {
    close()
    setName("")
    setLeft(false)
    onChoose(id)
  }
  const save = (event: FormEvent) => {
    event.preventDefault()
    // This form is drawn outside the other one, but React would still tell it.
    event.stopPropagation()
    // A second tap comes after it closed.
    if (!open) return
    if (!name.trim() || same) {
      setProblem(same ? null : "empty")
      setLeft(true)
      return (event.currentTarget as HTMLFormElement).querySelector("input")?.focus()
    }
    const id = onCreate(name)
    if (id) done(id)
    else setProblem("saving")
  }

  return (
    <>
      <Button look="text" onClick={() => setOpen(true)}>
        <Plus className="icon" aria-hidden="true" />
        Create new category
        {about && <span className="spoken"> {about}</span>}
      </Button>
      {open &&
        createPortal(
          <Sheet title="Create new category" onClose={close}>
            <form onSubmit={save} noValidate>
              <TextField
                label="Name"
                value={name}
                problem={problem === "empty" ? messages.categoryNameMissing : same && left ? messages.categoryExists(same.name) : null}
                onBlur={() => setLeft(true)}
                onChange={(event) => {
                  setName(event.target.value)
                  setProblem(null)
                }}
              />
              {same && left && <Button onClick={() => done(same.id)}>Use {same.name}</Button>}
              <div className="sheet-end">
                <div role="alert">
                  {problem === "saving" && (
                    <ErrorNotice>
                      <p>{messages.notSaved}</p>
                    </ErrorNotice>
                  )}
                </div>
                <Button look="main" type="submit">
                  {problem === "saving" ? "Try again" : "Save new category"}
                </Button>
                <Button look="text" onClick={close}>
                  Cancel
                </Button>
              </div>
            </form>
          </Sheet>,
          document.body,
        )}
    </>
  )
}
