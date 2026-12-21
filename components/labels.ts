import type { QuestionType } from '@/lib/ai/schemas'

export const TYPE_LABEL: Record<QuestionType, string> = {
  behavioral: 'Behavioral', technical: 'Technical', role_fit: 'Role fit',
}
