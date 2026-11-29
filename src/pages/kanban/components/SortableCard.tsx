import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import * as motion from "motion/react-client"
import type { CardRow } from "../types"
import { EASE } from "../constants"
import { cardId } from "../utils"
import CardContent from "./CardContent"

export default function SortableCard({ card, index, isDragging, onClick }: { card: CardRow; index: number; isDragging: boolean; onClick: () => void }) {
  let { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: cardId(card) })
  return (
    <motion.div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes} {...listeners} onClick={onClick} layout
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: isDragging ? 0.2 : 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
      transition={{ duration: 0.15, delay: index * 0.015, ease: EASE }}>
      <CardContent card={card} />
    </motion.div>
  )
}
