import { HEALTH_CONDITIONS, NONE_CONDITION_ID, type HealthCondition } from '../data/catalog'

/** "None of the above" and real conditions are mutually exclusive. */
export function toggleCondition(
  selected: readonly string[],
  id: string,
  checked: boolean,
): string[] {
  if (!checked) return selected.filter((selectedId) => selectedId !== id)
  if (id === NONE_CONDITION_ID) return [NONE_CONDITION_ID]

  const withoutNone = selected.filter((selectedId) => selectedId !== NONE_CONDITION_ID)
  return withoutNone.includes(id) ? withoutNone : [...withoutNone, id]
}

export function needsMedicalClearance(selectedIds: readonly string[]): boolean {
  return HEALTH_CONDITIONS.some(
    (condition) => condition.requiresMedicalClearance && selectedIds.includes(condition.id),
  )
}

const CATEGORY_LABELS: Record<string, string> = {
  cardiovascular: 'Heart and circulation',
  metabolic: 'Metabolic',
  respiratory: 'Breathing',
  musculoskeletal: 'Bones, joints and muscles',
  neurological: 'Neurological',
  other: 'Other',
}

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export interface ConditionGroup {
  category: string
  label: string
  conditions: HealthCondition[]
}

/** Groups conditions for display, in the order categories first appear. Excludes "none". */
export function groupConditionsByCategory(): ConditionGroup[] {
  const groups = new Map<string, ConditionGroup>()
  for (const condition of HEALTH_CONDITIONS) {
    if (condition.id === NONE_CONDITION_ID) continue
    let group = groups.get(condition.category)
    if (!group) {
      group = {
        category: condition.category,
        label: CATEGORY_LABELS[condition.category] ?? titleCase(condition.category),
        conditions: [],
      }
      groups.set(condition.category, group)
    }
    group.conditions.push(condition)
  }
  return [...groups.values()]
}
