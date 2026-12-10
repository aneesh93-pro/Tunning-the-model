import type {
  ActivityCategory,
  ActivityNavTarget,
  WorkspaceActivityItem,
} from '../shared/types';

export type { ActivityCategory, ActivityNavTarget, WorkspaceActivityItem };

export interface ActivityCategoryCounts {
  all: number;
  testing: number;
  evaluation: number;
  comparison: number;
  training: number;
  dataset: number;
  model: number;
  workspace: number;
}

const ACTION_LABELS: Record<string, string> = {
  PLAYGROUND_CHAT_TEST: 'Playground Chat Test',
  PLAYGROUND_MODEL_REPORT: 'Playground Model Test',
  PLAYGROUND_BATCH_TEST: 'Playground All-Models Benchmark',
  SAVE_PLAYGROUND_SESSION: 'Saved Playground Session',
  RUN_EVALUATION: 'Model Evaluation',
  RUN_COMPARISON: 'Model Comparison',
  START_TRAINING: 'Started Fine-Tuning Run',
  COMPLETE_TRAINING: 'Completed Training & Registered Adapter',
  UPLOAD_DATASET: 'Dataset Imported',
  VALIDATE_DATASET: 'Dataset Validated',
  AUTO_PREPARE_DATASET: 'Dataset Auto-Prepared',
  PREPROCESS_DATASET: 'Dataset Preprocessed & Split',
  EXPORT_DATASET: 'Dataset Exported',
  DELETE_DATASET: 'Dataset Removed',
  VALIDATE_HF_MODEL: 'Validated Hugging Face Model',
  DEPLOY_MODEL: 'Model Deployment Updated',
  DOWNLOAD_MODEL: 'Adapter Bundle Downloaded',
  DELETE_MODEL: 'Registered Model Deleted',
  UPDATE_WORKSPACE: 'Workspace Updated',
  CREATE_API_KEY: 'API Key Generated',
  REVOKE_API_KEY: 'API Key Revoked',
};

export function classifyAuditAction(
  action: string,
  resourceType = ''
): ActivityCategory {
  const act = action.toUpperCase();
  const res = resourceType.toLowerCase();

  if (
    act.startsWith('PLAYGROUND_') ||
    res === 'playground_report' ||
    res === 'playground_chat'
  ) {
    return 'testing';
  }
  if (act === 'RUN_COMPARISON' || res === 'comparison') {
    return 'comparison';
  }
  if (act.includes('EVALUATION') || res === 'evaluation') {
    return 'evaluation';
  }
  if (act.includes('TRAINING') || res === 'experiment') {
    return 'training';
  }
  if (act.includes('DATASET') || res === 'dataset') {
    return 'dataset';
  }
  if (
    act.includes('MODEL') ||
    res === 'registered_model' ||
    res === 'model_hub'
  ) {
    return 'model';
  }
  return 'workspace';
}

export function formatActivityActionLabel(action: string): string {
  const known = ACTION_LABELS[action.toUpperCase()];
  if (known) return known;
  return action
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getActivityTargetSection(
  category: ActivityCategory,
  action: string,
  resourceType = ''
): ActivityNavTarget {
  const act = action.toUpperCase();
  const res = resourceType.toLowerCase();

  if (category === 'testing') return 'playground';
  if (category === 'comparison') return 'comparison';
  if (category === 'evaluation') return 'evaluation';
  if (category === 'training') return 'monitor';
  if (category === 'dataset') return 'datasets';
  if (category === 'model') {
    if (act === 'VALIDATE_HF_MODEL' || res === 'model_hub') return 'models';
    return 'registry';
  }
  return 'settings';
}

export function mapAuditRowToActivityItem(row: {
  id: number | string;
  actor?: string;
  action: string;
  resource_type: string;
  resource_id: string;
  detail: string;
  created_at: string;
}): WorkspaceActivityItem {
  const action = String(row.action);
  const resourceType = String(row.resource_type);
  const category = classifyAuditAction(action, resourceType);
  return {
    id: `act_${row.id}`,
    action,
    label: formatActivityActionLabel(action),
    category,
    resourceType,
    resourceId: String(row.resource_id),
    detail: String(row.detail),
    actor: String(row.actor ?? 'ml-engineer@minimind.local'),
    createdAt: String(row.created_at),
    targetSection: getActivityTargetSection(category, action, resourceType),
  };
}

export function buildActivityCategoryCounts(
  items: ReadonlyArray<Pick<WorkspaceActivityItem, 'category'>>
): ActivityCategoryCounts {
  const counts: ActivityCategoryCounts = {
    all: items.length,
    testing: 0,
    evaluation: 0,
    comparison: 0,
    training: 0,
    dataset: 0,
    model: 0,
    workspace: 0,
  };
  for (const item of items) {
    counts[item.category] += 1;
  }
  return counts;
}

export function filterActivityItems(
  items: ReadonlyArray<WorkspaceActivityItem>,
  category: 'all' | ActivityCategory,
  query: string
): WorkspaceActivityItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.action.toLowerCase().includes(q) ||
      item.detail.toLowerCase().includes(q) ||
      item.resourceId.toLowerCase().includes(q) ||
      item.resourceType.toLowerCase().includes(q)
    );
  });
}

export function formatRelativeActivityTime(
  isoTimestamp: string,
  now: Date = new Date()
): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  const diffMs = Math.max(0, now.getTime() - parsed.getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return isoTimestamp.slice(0, 10);
}
