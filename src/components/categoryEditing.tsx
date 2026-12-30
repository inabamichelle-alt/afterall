import { ChevronRight, Pencil, Plus } from "lucide-react"
import { useId, useRef, useState, type FormEvent } from "react"
import { createPortal } from "react-dom"
import { messages } from "../content/messages"
import { categoryIcons, changeCategory, createCategory, deleteCategory, findSameName, isCategoryUsed, usesOf } from "../logic/categories"
import type { AppData, Category } from "../logic/types"
import { useApp } from "../state/store"
import { CategoryIcon } from "./categoryIcons"
import { Button } from "./controls"
import { SelectField, TextField } from "./fields"
import { focusFirstProblem, SheetEnd, submit, usePlanForm } from "./forms"
import { ErrorNotice } from "./notices"
import { Sheet } from "./sheets"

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

// ---------- Changing the categories (UC-37) ----------

/** A row for each category. Tapping one opens it. */
export function CategoryList({ onOpen }: { onOpen: (categoryId: string) => void }) {
  const { data } = useApp()
  return (
    <ul>
      {data.categories.map((category) => (
        <li key={category.id}>
          <button type="button" className="row row-link row-button" onClick={() => onOpen(category.id)}>
            <CategoryIcon icon={category.icon} />
            <span className="row-words">
              <span className="row-name">{category.name}</span>
            </span>
            <ChevronRight className="icon" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Name and icon, or a new category with null. Deleting asks where its expenses go (EC-34). */
export function CategoryEditSheet({
  category,
  onClose,
  onDeleted,
  nested = false,
}: {
  category: Category | null
  onClose: () => void
  /** What was chosen in a form behind this sheet may be gone. `to` is empty when nothing had to move. */
  onDeleted?: ((id: string, to: string) => void) | undefined
  nested?: boolean
}) {
  // Kept: it may be gone while the sheet is closing.
  const [start] = useState(category)
  const group = useId()
  const [name, setName] = useState(start?.name ?? "")
  const [icon, setIcon] = useState(start?.icon ?? "")
  const [checked, setChecked] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [moveTo, setMoveTo] = useState("")
  const [moveProblem, setMoveProblem] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const changed = name.trim() !== (start?.name ?? "") || icon !== (start?.icon ?? "")
  const { app, save, leave, close, failed, question } = usePlanForm(onClose, changed, nested)
  const { data } = app
  const same = name.trim() ? findSameName(data.categories, name, start?.id) : undefined
  const problem = !name.trim() ? messages.categoryNameMissing : same ? messages.categoryExists(same.name) : null

  const done = () => {
    setChecked(true)
    if (problem) return requestAnimationFrame(() => focusFirstProblem(form.current))
    if (!changed) return leave()
    if (start) return save((now) => changeCategory(now, start.id, name, icon), () => messages.categoryChanged)
    save(
      (now) => {
        const made = createCategory(now, name)
        return icon ? changeCategory(made.data, made.id, name, icon) : made.data
      },
      () => messages.categoryAdded(name.trim()),
    )
  }

  const uses = start ? usesOf(data, start.id) : 0
  const hasLimit = data.caps.some((cap) => cap.categoryId === start?.id)
  const others = data.categories.filter((c) => c.id !== start?.id)
  const remove = () => {
    if (!start) return
    if (uses > 0 && !moveTo) return setMoveProblem(true)
    const to = others.find((c) => c.id === moveTo)?.name
    onDeleted?.(start.id, moveTo)
    save(
      (now) => deleteCategory(now, start.id, moveTo),
      () => (to ? messages.categoryDeletedInto(start.name, to) : messages.categoryDeleted(start.name)),
    )
  }

  if (deleting && start) {
    return (
      // A sheet of its own, so its title gets the focus and is read.
      <Sheet key="delete" title={messages.deleteCategory(start.name)} onClose={close}>
        <form onSubmit={submit(() => setDeleting(false))} noValidate>
          <p className="sheet-line">{uses > 0 ? messages.whereTo(uses, hasLimit) : messages.onlyLimit}</p>
          {uses > 0 && (
            <SelectField
              label="Move them to"
              value={moveTo}
              problem={moveProblem && !moveTo ? messages.chooseCategory : null}
              onChange={(event) => setMoveTo(event.target.value)}
              options={[{ value: "", label: "Choose one" }, ...others.map((c) => ({ value: c.id, label: c.name }))]}
            />
          )}
          <SheetEnd failed={false} problem={failed ? messages.notSaved : null} label="Keep it">
            <Button onClick={remove}>Delete category</Button>
          </SheetEnd>
        </form>
        {question}
      </Sheet>
    )
  }

  return (
    <Sheet title={start ? "Edit category" : "Create new category"} onClose={close}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        <TextField
          label="Name"
          value={name}
          problem={checked ? problem : null}
          onBlur={() => name && setChecked(true)}
          onChange={(event) => setName(event.target.value)}
        />
        <fieldset className="icon-choice">
          <legend>Icon</legend>
          <div className="chips">
            {categoryIcons.map((name) => (
              <label className="chip chip-icon" key={name}>
                <input type="radio" name={group} checked={icon === name} onChange={() => setIcon(name)} />
                <CategoryIcon icon={name} />
                <span className="spoken">{name.replaceAll("-", " ")}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <SheetEnd failed={failed} label={start ? "Save" : "Save new category"}>
          {start && (others.length > 0 || !uses) && (
            <Button look="text" onClick={() => (isCategoryUsed(data, start.id) ? setDeleting(true) : remove())}>
              Delete category
            </Button>
          )}
        </SheetEnd>
        {start && !others.length && uses > 0 && <p className="sheet-line">{messages.onlyCategory}</p>}
      </form>
      {question}
    </Sheet>
  )
}

/** The same screen as in Settings, over the expense that is being sorted. Nothing typed there is lost. */
export function EditCategories({ onDeleted }: { onDeleted: (id: string, to: string) => void }) {
  const { data } = useApp()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  return (
    <>
      <Button look="text" onClick={() => setOpen(true)}>
        <Pencil className="icon" aria-hidden="true" />
        Edit categories
      </Button>
      {open &&
        createPortal(
          <Sheet title="Categories" onClose={() => setOpen(false)}>
            <CategoryList onOpen={setEditing} />
            <Button look="text" onClick={() => setEditing("new")}>
              <Plus className="icon" aria-hidden="true" />
              Create new category
            </Button>
            {editing &&
              createPortal(
                <CategoryEditSheet
                  nested
                  key={editing}
                  category={data.categories.find((c) => c.id === editing) ?? null}
                  onDeleted={onDeleted}
                  onClose={() => setEditing(null)}
                />,
                document.body,
              )}
          </Sheet>,
          document.body,
        )}
    </>
  )
}
