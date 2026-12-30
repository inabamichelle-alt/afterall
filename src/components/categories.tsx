import { Check, ChevronDown } from "lucide-react"
import { useId, useState } from "react"
import { categoryOf } from "../logic/budget"
import type { AppData, Category } from "../logic/types"
import { CreateCategory, EditCategories } from "./categoryEditing"
import { CategoryIcon } from "./categoryIcons"
import { Button } from "./controls"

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
  return (
    <label className="chip">
      <input type="radio" name={group} checked={checked} disabled={disabled} onChange={onChoose} />
      <CategoryIcon icon={category.icon} />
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
        <EditCategories onDeleted={(gone, to) => chosen === gone && onChoose(to)} />
      </div>
    </fieldset>
  )
}
