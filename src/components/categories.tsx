import {
  Car, Check, ChevronDown, HeartPulse, House, ShoppingBag, ShoppingBasket, Tag, Ticket, Utensils, type LucideIcon,
} from "lucide-react"
import { useId, useState } from "react"
import { categoryOf } from "../logic/budget"
import type { AppData, Category } from "../logic/types"
import { Button } from "./controls"

const icons: Record<string, LucideIcon> = {
  "shopping-basket": ShoppingBasket,
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  ticket: Ticket,
  house: House,
  "heart-pulse": HeartPulse,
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
}: {
  data: AppData
  /** The suggested or current category, always shown first. */
  first: string | null
  chosen: string | null
  reason?: string | null
  /** False when the sheet's own title already says it. */
  titled?: boolean
  onChoose: (categoryId: string) => void
}) {
  const id = useId()
  const [all, setAll] = useState(false)
  const start = data.categories.filter((c) => c.id === first)
  const others = byUse(data).filter((c) => c.id !== first)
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
      {!all && others.length > OTHERS && (
        <Button look="text" onClick={() => setAll(true)}>
          All categories
          <ChevronDown className="icon" aria-hidden="true" />
        </Button>
      )}
    </fieldset>
  )
}
