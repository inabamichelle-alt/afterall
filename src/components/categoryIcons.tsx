import {
  Baby, Bike, Book, Briefcase, Car, Coffee, Dumbbell, Gamepad, Gift, GraduationCap, HeartHandshake, HeartPulse, House, Music,
  PawPrint, Plane, Scissors, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Sprout, Tag, Ticket, Utensils, Wrench, type LucideIcon,
} from "lucide-react"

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

export function CategoryIcon({ icon }: { icon: string }) {
  const Icon = icons[icon] ?? Tag
  return <Icon className="icon" aria-hidden="true" />
}
